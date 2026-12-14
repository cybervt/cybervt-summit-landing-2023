-- ═══════════════════════════════════════════════════════════════════════════
--  SummitCTF 2027 — The High Roller Room
--  Session scheduling, seat reservations, and the door console.
--
--  Run this file in the Supabase SQL editor (as the `postgres` role) for the
--  club project. It is additive: it does not touch the existing meeting
--  check-in tables or functions.
--
--  After running it, set the console passcode (see the bottom of this file).
-- ═══════════════════════════════════════════════════════════════════════════

-- Supabase keeps extensions in their own schema; make sure it exists first.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ───────────────────────────────────────────────────────────────────────────
--  Tables
-- ───────────────────────────────────────────────────────────────────────────

-- One row = one 45 minute session. Several tables run in parallel per session.
create table if not exists public.hrr_slots (
	id               uuid primary key default gen_random_uuid(),
	day              date not null,
	start_time       time not null,
	duration_minutes int  not null default 45 check (duration_minutes > 0),
	tables_count     int  not null default 1 check (tables_count > 0),
	is_open          boolean not null default true,
	notes            text,
	created_at       timestamptz not null default now()
);

create unique index if not exists hrr_slots_session_key
	on public.hrr_slots (day, start_time);

-- A crew that holds a seat in a session.
create table if not exists public.hrr_signups (
	id                uuid primary key default gen_random_uuid(),
	slot_id           uuid not null references public.hrr_slots (id) on delete cascade,
	table_no          int  not null check (table_no > 0),
	team_name         text not null,
	affiliation       text,
	contact_email     text not null,
	members           jsonb not null default '[]'::jsonb,
	status            text not null default 'booked'
	                  check (status in ('booked', 'checked_in', 'checked_out', 'no_show', 'cancelled')),
	confirmation_code text not null unique,
	notes             text,
	created_at        timestamptz not null default now(),
	checked_in_at     timestamptz,
	checked_out_at    timestamptz,
	updated_at        timestamptz not null default now()
);

create index if not exists hrr_signups_slot_idx on public.hrr_signups (slot_id);
create index if not exists hrr_signups_status_idx on public.hrr_signups (status);

-- The console passcode. The passcode itself is never stored, only a bcrypt hash.
create table if not exists public.hrr_admins (
	label         text primary key,
	passcode_hash text not null,
	created_at    timestamptz not null default now(),
	updated_at    timestamptz not null default now()
);

-- Short lived sessions minted when the passcode is accepted.
create table if not exists public.hrr_admin_sessions (
	token      text primary key,
	actor      text not null default 'officer',
	created_at timestamptz not null default now(),
	expires_at timestamptz not null
);

-- Failed passcode attempts, used to throttle guessing.
create table if not exists public.hrr_login_attempts (
	id  bigint generated always as identity primary key,
	at  timestamptz not null default now(),
	ok  boolean not null default false
);

create index if not exists hrr_login_attempts_at_idx on public.hrr_login_attempts (at);

-- Everything that happens at the door.
create table if not exists public.hrr_audit (
	id         bigint generated always as identity primary key,
	at         timestamptz not null default now(),
	actor      text,
	action     text not null,
	signup_id  uuid,
	detail     jsonb
);

create index if not exists hrr_audit_at_idx on public.hrr_audit (at desc);

-- ───────────────────────────────────────────────────────────────────────────
--  Row level security
--
--  The browser only ever talks to Postgres through the functions below, so the
--  base tables stay locked down and competitors can never read another crew's
--  email address.
-- ───────────────────────────────────────────────────────────────────────────

alter table public.hrr_slots enable row level security;
alter table public.hrr_signups enable row level security;
alter table public.hrr_admins enable row level security;
alter table public.hrr_admin_sessions enable row level security;
alter table public.hrr_login_attempts enable row level security;
alter table public.hrr_audit enable row level security;

revoke all on public.hrr_slots from anon, authenticated;
revoke all on public.hrr_signups from anon, authenticated;
revoke all on public.hrr_admins from anon, authenticated;
revoke all on public.hrr_admin_sessions from anon, authenticated;
revoke all on public.hrr_login_attempts from anon, authenticated;
revoke all on public.hrr_audit from anon, authenticated;

-- Public view: sessions plus which tables are taken. No crew details leak here.
create or replace view public.hrr_slot_availability as
	select s.id,
	       s.day,
	       s.start_time,
	       s.duration_minutes,
	       s.tables_count,
	       s.is_open,
	       s.notes,
	       coalesce(
	         array_agg(g.table_no) filter (where g.status <> 'cancelled'),
	         '{}'::int[]
	       ) as taken_tables
	from public.hrr_slots s
	left join public.hrr_signups g on g.slot_id = s.id
	group by s.id;

grant select on public.hrr_slot_availability to anon, authenticated;

-- ───────────────────────────────────────────────────────────────────────────
--  Helpers
-- ───────────────────────────────────────────────────────────────────────────

-- Actor behind a console token, or null when the token is missing/expired.
create or replace function public.hrr_admin_actor(p_token text)
returns text
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
	v_actor text;
begin
	if p_token is null or p_token = '' then
		return null;
	end if;

	select actor into v_actor
	from public.hrr_admin_sessions
	where token = p_token and expires_at > now();

	return v_actor;
end;
$$;

-- ───────────────────────────────────────────────────────────────────────────
--  Public functions (competitors)
-- ───────────────────────────────────────────────────────────────────────────

-- Claim a seat. Assigns the lowest free table in the session, atomically.
create or replace function public.hrr_book_slot(
	p_slot_id       uuid,
	p_team_name     text,
	p_contact_email text,
	p_members       jsonb,
	p_affiliation   text default null,
	p_notes         text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
	v_slot  public.hrr_slots;
	v_taken integer;
	v_table integer;
	v_code  text;
begin
	if p_team_name is null or length(trim(p_team_name)) < 2 then
		return jsonb_build_object('ok', false, 'error', 'Enter a crew name.');
	end if;

	if p_contact_email is null or p_contact_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
		return jsonb_build_object('ok', false, 'error', 'Enter a valid contact email.');
	end if;

	if p_members is null or jsonb_typeof(p_members) <> 'array'
	   or jsonb_array_length(p_members) < 1 or jsonb_array_length(p_members) > 4 then
		return jsonb_build_object('ok', false, 'error', 'A crew must have between 1 and 4 members.');
	end if;

	-- Lock the session so two crews cannot grab the same table.
	select * into v_slot
	from public.hrr_slots
	where id = p_slot_id
	for update;

	if not found then
		return jsonb_build_object('ok', false, 'error', 'That session no longer exists.');
	end if;

	if not v_slot.is_open then
		return jsonb_build_object('ok', false, 'error', 'That session is closed.');
	end if;

	select count(*) into v_taken
	from public.hrr_signups
	where slot_id = p_slot_id and status <> 'cancelled';

	if v_taken >= v_slot.tables_count then
		return jsonb_build_object('ok', false, 'error', 'That session is full.');
	end if;

	if exists (
		select 1 from public.hrr_signups
		where slot_id = p_slot_id
		  and status <> 'cancelled'
		  and lower(contact_email) = lower(trim(p_contact_email))
	) then
		return jsonb_build_object('ok', false, 'error', 'That email already holds a seat in this session.');
	end if;

	-- Lowest free table.
	select coalesce(min(candidate), 1) into v_table
	from generate_series(1, v_slot.tables_count) as candidate
	where not exists (
		select 1 from public.hrr_signups s
		where s.slot_id = p_slot_id and s.table_no = candidate and s.status <> 'cancelled'
	);

	loop
		v_code := upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6));
		exit when not exists (select 1 from public.hrr_signups where confirmation_code = v_code);
	end loop;

	insert into public.hrr_signups (
		slot_id, table_no, team_name, affiliation, contact_email, members, confirmation_code, notes
	) values (
		p_slot_id,
		v_table,
		trim(p_team_name),
		nullif(trim(p_affiliation), ''),
		lower(trim(p_contact_email)),
		p_members,
		v_code,
		nullif(trim(p_notes), '')
	);

	insert into public.hrr_audit (actor, action, detail)
	values (trim(p_team_name), 'book', jsonb_build_object('slot', p_slot_id, 'table', v_table, 'code', v_code));

	return jsonb_build_object(
		'ok', true,
		'code', v_code,
		'slot_id', p_slot_id,
		'table_no', v_table,
		'day', v_slot.day,
		'start_time', to_char(v_slot.start_time, 'HH24:MI'),
		'duration_minutes', v_slot.duration_minutes,
		'team_name', trim(p_team_name),
		'affiliation', nullif(trim(p_affiliation), ''),
		'contact_email', lower(trim(p_contact_email)),
		'members', p_members,
		'status', 'booked',
		'notes', nullif(trim(p_notes), ''),
		'created_at', now()
	);
end;
$$;

-- Look up your own booking (code + email).
create or replace function public.hrr_get_booking(p_code text, p_email text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
	v_row public.hrr_signups;
	v_slot public.hrr_slots;
begin
	select * into v_row
	from public.hrr_signups
	where confirmation_code = upper(trim(p_code))
	  and lower(contact_email) = lower(trim(p_email))
	  and status <> 'cancelled';

	if not found then
		return jsonb_build_object('ok', false, 'error', 'No seat matches that code and email.');
	end if;

	select * into v_slot from public.hrr_slots where id = v_row.slot_id;

	return jsonb_build_object(
		'ok', true,
		'confirmation_code', v_row.confirmation_code,
		'slot_id', v_row.slot_id,
		'table_no', v_row.table_no,
		'day', v_slot.day,
		'start_time', to_char(v_slot.start_time, 'HH24:MI'),
		'duration_minutes', v_slot.duration_minutes,
		'team_name', v_row.team_name,
		'affiliation', v_row.affiliation,
		'contact_email', v_row.contact_email,
		'members', v_row.members,
		'status', v_row.status,
		'notes', v_row.notes,
		'created_at', v_row.created_at,
		'checked_in_at', v_row.checked_in_at,
		'checked_out_at', v_row.checked_out_at
	);
end;
$$;

-- Give up a seat.
create or replace function public.hrr_cancel_booking(p_code text, p_email text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
	v_row public.hrr_signups;
begin
	select * into v_row
	from public.hrr_signups
	where confirmation_code = upper(trim(p_code))
	  and lower(contact_email) = lower(trim(p_email))
	for update;

	if not found then
		return jsonb_build_object('ok', false, 'error', 'No seat matches that code and email.');
	end if;

	update public.hrr_signups
	set status = 'cancelled', updated_at = now()
	where id = v_row.id;

	insert into public.hrr_audit (actor, action, signup_id)
	values (v_row.team_name, 'cancel', v_row.id);

	return jsonb_build_object('ok', true);
end;
$$;

-- Set or rotate the console passcode. Run this from the SQL editor (as postgres);
-- it is not reachable from the browser.
create or replace function public.hrr_set_passcode(p_passcode text, p_label text default 'Shared console')
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
	if p_passcode is null or length(p_passcode) < 4 then
		raise exception 'The console passcode must be at least 4 characters.';
	end if;

	insert into public.hrr_admins (label, passcode_hash, updated_at)
	values (p_label, crypt(p_passcode, gen_salt('bf')), now())
	on conflict (label) do update
		set passcode_hash = excluded.passcode_hash,
		    updated_at = now();
end;
$$;

revoke execute on function public.hrr_set_passcode(text, text) from public;

-- ───────────────────────────────────────────────────────────────────────────
--  Console functions (officers)
-- ───────────────────────────────────────────────────────────────────────────

-- Exchange the console passcode for a session token.
create or replace function public.hrr_admin_login(p_passcode text, p_actor text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
	v_hash  text;
	v_token text;
	v_actor text;
begin
	select passcode_hash into v_hash from public.hrr_admins limit 1;

	if v_hash is null then
		return jsonb_build_object('ok', false, 'error', 'The console passcode has not been set yet.');
	end if;

	-- Throttle brute force.
	if (
		select count(*) from public.hrr_login_attempts
		where ok = false and at > now() - interval '15 minutes'
	) >= 8 then
		return jsonb_build_object('ok', false, 'error', 'Too many attempts. Wait 15 minutes.');
	end if;

	if crypt(coalesce(p_passcode, ''), v_hash) <> v_hash then
		insert into public.hrr_login_attempts (ok) values (false);
		return jsonb_build_object('ok', false, 'error', 'Invalid passcode.');
	end if;

	insert into public.hrr_login_attempts (ok) values (true);

	v_actor := coalesce(nullif(trim(p_actor), ''), 'officer');
	v_token := encode(gen_random_bytes(24), 'hex');

	insert into public.hrr_admin_sessions (token, actor, expires_at)
	values (v_token, v_actor, now() + interval '12 hours');

	-- One live session per officer label.
	delete from public.hrr_admin_sessions
	where actor = v_actor and token <> v_token;

	insert into public.hrr_audit (actor, action, detail)
	values (v_actor, 'login', jsonb_build_object('ok', true));

	return jsonb_build_object('ok', true, 'token', v_token, 'actor', v_actor);
end;
$$;

-- The roster for one day.
create or replace function public.hrr_admin_roster(p_token text, p_day date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
	v_actor text;
	v_slots jsonb;
begin
	v_actor := public.hrr_admin_actor(p_token);

	if v_actor is null then
		return jsonb_build_object('ok', false, 'error', 'Console session expired. Sign in again.');
	end if;

	select coalesce(jsonb_agg(slot_row order by (slot_row ->> 'start_time')::time), '[]'::jsonb)
	into v_slots
	from (
		select jsonb_build_object(
			'id', s.id,
			'day', s.day,
			'start_time', to_char(s.start_time, 'HH24:MI'),
			'duration_minutes', s.duration_minutes,
			'tables_count', s.tables_count,
			'is_open', s.is_open,
			'notes', s.notes,
			'signups', (
				select coalesce(jsonb_agg(jsonb_build_object(
					'id', g.id,
					'slot_id', g.slot_id,
					'table_no', g.table_no,
					'team_name', g.team_name,
					'affiliation', g.affiliation,
					'contact_email', g.contact_email,
					'members', g.members,
					'status', g.status,
					'confirmation_code', g.confirmation_code,
					'notes', g.notes,
					'created_at', g.created_at,
					'checked_in_at', g.checked_in_at,
					'checked_out_at', g.checked_out_at
				) order by g.table_no), '[]'::jsonb)
				from public.hrr_signups g
				where g.slot_id = s.id and g.status <> 'cancelled'
			)
		) as slot_row
		from public.hrr_slots s
		where s.day = p_day
	) as slots;

	return jsonb_build_object('ok', true, 'actor', v_actor, 'slots', v_slots);
end;
$$;

-- Check a crew in.
create or replace function public.hrr_check_in(p_token text, p_signup_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
	v_actor text;
	v_row   public.hrr_signups;
begin
	v_actor := public.hrr_admin_actor(p_token);

	if v_actor is null then
		return jsonb_build_object('ok', false, 'error', 'Console session expired. Sign in again.');
	end if;

	select * into v_row from public.hrr_signups where id = p_signup_id for update;

	if not found then
		return jsonb_build_object('ok', false, 'error', 'That booking is gone.');
	end if;

	if v_row.status = 'checked_in' then
		return jsonb_build_object('ok', true, 'status', 'checked_in', 'checked_in_at', v_row.checked_in_at);
	end if;

	if v_row.status = 'checked_out' then
		return jsonb_build_object('ok', false, 'error', 'That session already ended.');
	end if;

	update public.hrr_signups
	set status = 'checked_in', checked_in_at = now(), updated_at = now()
	where id = v_row.id;

	insert into public.hrr_audit (actor, action, signup_id)
	values (v_actor, 'check_in', v_row.id);

	return jsonb_build_object('ok', true, 'status', 'checked_in', 'checked_in_at', now());
end;
$$;

-- Check a crew out.
create or replace function public.hrr_check_out(p_token text, p_signup_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
	v_actor text;
	v_row   public.hrr_signups;
begin
	v_actor := public.hrr_admin_actor(p_token);

	if v_actor is null then
		return jsonb_build_object('ok', false, 'error', 'Console session expired. Sign in again.');
	end if;

	select * into v_row from public.hrr_signups where id = p_signup_id for update;

	if not found then
		return jsonb_build_object('ok', false, 'error', 'That booking is gone.');
	end if;

	update public.hrr_signups
	set status = 'checked_out', checked_out_at = now(), updated_at = now()
	where id = v_row.id;

	insert into public.hrr_audit (actor, action, signup_id)
	values (v_actor, 'check_out', v_row.id);

	return jsonb_build_object('ok', true, 'status', 'checked_out', 'checked_out_at', now());
end;
$$;

-- Mark a crew as a no-show.
create or replace function public.hrr_mark_no_show(p_token text, p_signup_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
	v_actor text;
	v_row   public.hrr_signups;
begin
	v_actor := public.hrr_admin_actor(p_token);

	if v_actor is null then
		return jsonb_build_object('ok', false, 'error', 'Console session expired. Sign in again.');
	end if;

	select * into v_row from public.hrr_signups where id = p_signup_id for update;

	if not found then
		return jsonb_build_object('ok', false, 'error', 'That booking is gone.');
	end if;

	update public.hrr_signups
	set status = 'no_show', updated_at = now()
	where id = v_row.id;

	insert into public.hrr_audit (actor, action, signup_id)
	values (v_actor, 'no_show', v_row.id);

	return jsonb_build_object('ok', true, 'status', 'no_show');
end;
$$;

-- Move a crew to a different session (and a free table there).
create or replace function public.hrr_move_slot(p_token text, p_signup_id uuid, p_slot_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
	v_actor text;
	v_row   public.hrr_signups;
	v_slot  public.hrr_slots;
	v_taken integer;
	v_table integer;
begin
	v_actor := public.hrr_admin_actor(p_token);

	if v_actor is null then
		return jsonb_build_object('ok', false, 'error', 'Console session expired. Sign in again.');
	end if;

	select * into v_slot from public.hrr_slots where id = p_slot_id for update;

	if not found then
		return jsonb_build_object('ok', false, 'error', 'That session no longer exists.');
	end if;

	select * into v_row from public.hrr_signups where id = p_signup_id for update;

	if not found then
		return jsonb_build_object('ok', false, 'error', 'That booking is gone.');
	end if;

	select count(*) into v_taken
	from public.hrr_signups
	where slot_id = p_slot_id and status <> 'cancelled' and id <> v_row.id;

	if v_taken >= v_slot.tables_count then
		return jsonb_build_object('ok', false, 'error', 'That session is full.');
	end if;

	select coalesce(min(candidate), 1) into v_table
	from generate_series(1, v_slot.tables_count) as candidate
	where not exists (
		select 1 from public.hrr_signups s
		where s.slot_id = p_slot_id and s.table_no = candidate and s.status <> 'cancelled'
	);

	update public.hrr_signups
	set slot_id = p_slot_id, table_no = v_table, updated_at = now()
	where id = v_row.id;

	insert into public.hrr_audit (actor, action, signup_id, detail)
	values (v_actor, 'move', v_row.id, jsonb_build_object('slot', p_slot_id, 'table', v_table));

	return jsonb_build_object('ok', true, 'slot_id', p_slot_id, 'table_no', v_table);
end;
$$;

-- Swap a crew to a different table in the same session (broken machine, etc).
create or replace function public.hrr_set_table(p_token text, p_signup_id uuid, p_table_no int)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
	v_actor text;
	v_row   public.hrr_signups;
begin
	v_actor := public.hrr_admin_actor(p_token);

	if v_actor is null then
		return jsonb_build_object('ok', false, 'error', 'Console session expired. Sign in again.');
	end if;

	select * into v_row from public.hrr_signups where id = p_signup_id for update;

	if not found then
		return jsonb_build_object('ok', false, 'error', 'That booking is gone.');
	end if;

	if exists (
		select 1 from public.hrr_signups s
		where s.slot_id = v_row.slot_id and s.table_no = p_table_no
		  and s.status <> 'cancelled' and s.id <> v_row.id
	) then
		return jsonb_build_object('ok', false, 'error', 'That table is already taken.');
	end if;

	update public.hrr_signups
	set table_no = p_table_no, updated_at = now()
	where id = v_row.id;

	insert into public.hrr_audit (actor, action, signup_id, detail)
	values (v_actor, 'set_table', v_row.id, jsonb_build_object('table', p_table_no));

	return jsonb_build_object('ok', true, 'table_no', p_table_no);
end;
$$;

-- Open/close a session, change its table count, or leave a note.
create or replace function public.hrr_admin_update_slot(
	p_token        text,
	p_slot_id      uuid,
	p_is_open      boolean default null,
	p_tables_count int default null,
	p_notes        text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
	v_actor text;
	v_slot  public.hrr_slots;
begin
	v_actor := public.hrr_admin_actor(p_token);

	if v_actor is null then
		return jsonb_build_object('ok', false, 'error', 'Console session expired. Sign in again.');
	end if;

	select * into v_slot from public.hrr_slots where id = p_slot_id for update;

	if not found then
		return jsonb_build_object('ok', false, 'error', 'That session no longer exists.');
	end if;

	update public.hrr_slots
	set is_open = coalesce(p_is_open, is_open),
	    tables_count = coalesce(p_tables_count, tables_count),
	    notes = case when p_notes is null then notes else nullif(trim(p_notes), '') end
	where id = p_slot_id;

	insert into public.hrr_audit (actor, action, signup_id, detail)
	values (v_actor, 'update_slot', p_slot_id, jsonb_build_object(
		'is_open', coalesce(p_is_open, v_slot.is_open),
		'tables_count', coalesce(p_tables_count, v_slot.tables_count),
		'notes', p_notes
	));

	return jsonb_build_object('ok', true);
end;
$$;

-- The door log.
create or replace function public.hrr_admin_audit(p_token text, p_limit int default 100)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
	v_actor text;
	v_rows  jsonb;
begin
	v_actor := public.hrr_admin_actor(p_token);

	if v_actor is null then
		return jsonb_build_object('ok', false, 'error', 'Console session expired. Sign in again.');
	end if;

	select coalesce(jsonb_agg(row_data), '[]'::jsonb)
	into v_rows
	from (
		select jsonb_build_object(
			'at', a.at,
			'actor', a.actor,
			'action', a.action,
			'signup_id', a.signup_id,
			'detail', a.detail
		) as row_data
		from public.hrr_audit a
		order by a.at desc
		limit least(coalesce(p_limit, 100), 500)
	) as recent;

	return jsonb_build_object('ok', true, 'entries', v_rows);
end;
$$;

-- ───────────────────────────────────────────────────────────────────────────
--  Grants
--
--  Public functions are callable by anyone (the browser). Console functions are
--  callable too, but each one verifies the session token first — the token is
--  the credential, so it must be reachable by the anon role.
-- ───────────────────────────────────────────────────────────────────────────

revoke execute on function public.hrr_book_slot(uuid, text, text, jsonb, text, text) from public;
revoke execute on function public.hrr_get_booking(text, text) from public;
revoke execute on function public.hrr_cancel_booking(text, text) from public;
revoke execute on function public.hrr_admin_login(text, text) from public;
revoke execute on function public.hrr_admin_roster(text, date) from public;
revoke execute on function public.hrr_check_in(text, uuid) from public;
revoke execute on function public.hrr_check_out(text, uuid) from public;
revoke execute on function public.hrr_mark_no_show(text, uuid) from public;
revoke execute on function public.hrr_move_slot(text, uuid, uuid) from public;
revoke execute on function public.hrr_set_table(text, uuid, int) from public;
revoke execute on function public.hrr_admin_update_slot(text, uuid, boolean, int, text) from public;
revoke execute on function public.hrr_admin_audit(text, int) from public;
revoke execute on function public.hrr_admin_actor(text) from public;

grant execute on function public.hrr_book_slot(uuid, text, text, jsonb, text, text) to anon, authenticated;
grant execute on function public.hrr_get_booking(text, text) to anon, authenticated;
grant execute on function public.hrr_cancel_booking(text, text) to anon, authenticated;
grant execute on function public.hrr_admin_login(text, text) to anon, authenticated;
grant execute on function public.hrr_admin_roster(text, date) to anon, authenticated;
grant execute on function public.hrr_check_in(text, uuid) to anon, authenticated;
grant execute on function public.hrr_check_out(text, uuid) to anon, authenticated;
grant execute on function public.hrr_mark_no_show(text, uuid) to anon, authenticated;
grant execute on function public.hrr_move_slot(text, uuid, uuid) to anon, authenticated;
grant execute on function public.hrr_set_table(text, uuid, int) to anon, authenticated;
grant execute on function public.hrr_admin_update_slot(text, uuid, boolean, int, text) to anon, authenticated;
grant execute on function public.hrr_admin_audit(text, int) to anon, authenticated;

-- ───────────────────────────────────────────────────────────────────────────
--  Seed the 2027 sessions
--
--  Day 1 (Saturday, March 20): the CTF pauses 1:00pm–2:50pm for the sponsor
--  window, so no sessions are seeded in that stretch.
--  Day 2 (Sunday, March 21): last session ends before the 3:00pm close.
-- ───────────────────────────────────────────────────────────────────────────

insert into public.hrr_slots (day, start_time, duration_minutes, tables_count)
select seed.day::date, seed.start_time::time, 45, 4
from (
	values
		('2027-03-20', '11:00'),
		('2027-03-20', '12:00'),
		('2027-03-20', '15:00'),
		('2027-03-20', '16:00'),
		('2027-03-20', '17:00'),
		('2027-03-20', '18:00'),
		('2027-03-20', '19:00'),
		('2027-03-21', '10:00'),
		('2027-03-21', '11:00'),
		('2027-03-21', '12:00'),
		('2027-03-21', '13:00')
) as seed(day, start_time)
on conflict (day, start_time) do nothing;

-- ───────────────────────────────────────────────────────────────────────────
--  Set the console passcode  ← run this after the migration
--
--    select public.hrr_set_passcode('YOUR-PASSCODE');
--
--  Running it again rotates the passcode. Everything the door console does
--  is written to public.hrr_audit.
-- ───────────────────────────────────────────────────────────────────────────
