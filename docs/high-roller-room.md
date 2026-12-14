# The High Roller Room — operator runbook

SummitCTF 2027 · March 20–21, 2027 · Data & Decision Sciences Building

The High Roller Room is a sealed, monitored room inside the casino where crews get 45
minutes on a clean Linux box with no internet, no AI, and no personal devices. This
document covers how the scheduling system behind it is deployed and how to run it on
the day of the event.

---

## 1. What is in the box

| Piece | Where | What it does |
| --- | --- | --- |
| Public sign-up | `/high-roller/` | Competitors pick a session, give a crew name and email, and get a confirmation code + table number. They can look the booking up again or cancel it. |
| Door console | `/high-roller/admin/` | Officers sign in with the shared passcode, see the roster for a day, check crews in and out, mark no-shows, move crews between sessions, and open/close sessions. |
| Door sheet | `/high-roller/door/` | A printable one-page version of the room rules for the air-gapped room (no laptops allowed, so the rules have to be on paper). |
| Database | `supabase/migrations/0001_high_roller_room.sql` | Postgres tables, RLS, and RPC functions. All authorization lives here. |
| Client | `src/lib/hrr/` | TypeScript API layer. Talks to Postgres over PostgREST; has a local-storage mock for demos. |

The site is a static export (`next build` + `next export`) deployed to GitHub Pages, so
there is no server component anywhere. The browser talks to Supabase directly with the
public anon key, which is safe to ship because every read and write is gated by RLS and
by Postgres functions.

---

## 2. One-time setup (an operator has to do this)

### 2.1 Apply the migration

1. Open the Supabase project for the club (project ref `zbzsxweftspjokwbtzua`).
2. Go to **SQL Editor → New query**.
3. Paste the whole of `supabase/migrations/0001_high_roller_room.sql` and run it as
   the `postgres` role.
4. The script is idempotent (`create table if not exists`, `create or replace
   function`), so re-running it is safe.

It creates:

- `hrr_slots` — one row per 45 minute session, with its table count and open/closed flag
- `hrr_signups` — one row per crew holding a seat (PII: contact email and member names)
- `hrr_admins` — the bcrypt hash of the console passcode
- `hrr_admin_sessions` — 12 hour console tokens
- `hrr_login_attempts` — failed passcode attempts, used to throttle guessing
- `hrr_audit` — the door log
- `hrr_slot_availability` — a public view: sessions plus which tables are taken
- RPCs: `hrr_book_slot`, `hrr_get_booking`, `hrr_cancel_booking`, `hrr_admin_login`,
  `hrr_admin_roster`, `hrr_admin_update_slot`, `hrr_check_in`, `hrr_check_out`,
  `hrr_mark_no_show`, `hrr_move_slot`, `hrr_set_table`, `hrr_admin_audit`,
  `hrr_set_passcode`

The migration seeds the 2027 session plan (see §4).

### 2.2 Set the console passcode

Still in the SQL editor, run:

```sql
select public.hrr_set_passcode('YOUR-PASSCODE');
```

Use something only the door staff know — it is the single credential that unlocks the
console. The passcode itself is never stored, only a bcrypt hash. Running the statement
again rotates it (all existing console tokens stop working).

`hrr_set_passcode` is not executable by the `anon` role, so nobody can set it from the
browser.

### 2.3 Point the site at the project

The build reads two optional environment variables and falls back to the club project
and its public anon key:

| Variable | Default |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://zbzsxweftspjokwbtzua.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the club's public anon key (in `src/lib/supabase.ts`) |
| `NEXT_PUBLIC_HRR_MOCK` | unset (real backend) |

In CI these come from **repository → Settings → Secrets and variables → Actions →
Variables**. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and
leave `NEXT_PUBLIC_HRR_MOCK` unset or `false` for the real thing. `NEXT_PUBLIC_HRR_MOCK=true`
runs the whole scheduler against `localStorage` instead — see §7.

### 2.4 Deploy

Push to `main`. The Pages workflow builds and exports the site. To check it locally:

```bash
npm install
npm run build && npx next export   # output lands in out/
```

---

## 3. Day-of operation

### 3.1 Before the doors open

1. Open `/high-roller/admin/` on the door laptop.
2. Sign in with the console passcode and your name (the name is what shows up in the
   audit log — write it so the log is useful later).
3. Confirm the roster loads for **Day 1**. If the sign-up page says "Sign-ups are not
   open yet", the migration has not been applied to the project the build is pointing
   at.
4. Print the door sheet (`/high-roller/door/` → **PRINT THIS SHEET**) and tape it to
   the door. The room has no internet, so the rules have to be on paper.
5. Check the tables: the console shows a table count per session. If the room is
   physically set up with a different number of stations, fix it in the console
   (session → tables) before sign-ups start.

### 3.2 Signing a crew in

1. The crew signs up on their own device at `/high-roller/` and gets a **confirmation
   code** and a **table number**. If they have no phone, an officer can enter the crew
   on their behalf from the console laptop — open the sign-up page in another tab.
2. At the door, look the crew up in the console (the console lists every crew for the
   session with its code).
3. Click **CHECK IN** when the crew is physically at the table and sitting down. That
   starts their 45 minutes.
4. Click **CHECK OUT** when they leave. If they never arrive by the time the session
   starts, mark them **NO SHOW** so the table can be released to the next crew in line.

### 3.3 Moving a crew

If a crew needs a different session (their machine failed, they want to move to a
later slot), use **MOVE** and pick the target session. The crew is re-assigned the
lowest free table in the new session and their status goes back to `booked`, so check
them in again.

### 3.4 Opening and closing a session

A closed session disappears from the public sign-up grid and rejects bookings. Close a
session when the room is not running — for example during the Saturday sponsor window
(1:00pm–2:50pm) or if a station goes down. Re-open it when you are ready; the toggle
is on the session row.

You can also leave a short note on a session ("Sponsor window", "2 tables only") — it
is shown on the public sign-up page.

### 3.5 When the room closes

Export the roster as CSV from the console for the record. The audit log
(`public.hrr_audit`) keeps every check-in, check-out, move, and session change with a
timestamp.

---

## 4. The seeded session plan

The migration seeds 11 sessions. `src/config.ts` holds the same plan so the mock
backend and the UI agree with the database.

| Day | Date | Sessions (45 min each) | Tables |
| --- | --- | --- | --- |
| Day 1 | Saturday, March 20, 2027 | 11:00am, 12:00pm, 3:00pm, 4:00pm, 5:00pm, 6:00pm, 7:00pm | 4 |
| Day 2 | Sunday, March 21, 2027 | 10:00am, 11:00am, noon, 1:00pm | 4 |

There is a gap between 12:00pm and 3:00pm on Saturday: the CTF pauses 1:00pm–2:50pm
for the sponsor window.

To change the plan, edit the `insert into public.hrr_slots ...` block at the bottom of
the migration and re-run it, or adjust rows directly in the SQL editor:

```sql
-- add a session
insert into public.hrr_slots (day, start_time, tables_count)
values ('2027-03-21', '14:00', 4);

-- remove one that has not been booked yet
delete from public.hrr_slots where day = '2027-03-21' and start_time = '13:00';

-- change how many tables it runs
update public.hrr_slots set tables_count = 2 where day = '2027-03-20' and start_time = '19:00';
```

If you change the plan, change `highRollerRoom.days[].slotTimes` in `src/config.ts` to
match and redeploy — that array is what the mock backend and the door sheet use.

---

## 5. How the data is protected

- **The roster is not public.** `hrr_signups` has RLS enabled and no policy for
  `anon`, so a competitor cannot read another crew's email address or member names by
  guessing a PostgREST query. The only public read is the `hrr_slot_availability` view,
  which exposes session times and which table numbers are taken — nothing else.
- **Booking is atomic.** `hrr_book_slot` locks the session row (`for update`) before
  assigning a table, so two crews cannot be given the same table when they sign up at
  the same moment.
- **One email, one seat per session.** A crew that books twice with the same email is
  rejected.
- **Lookups need both the code and the email.** `hrr_get_booking` and
  `hrr_cancel_booking` take the confirmation code *and* the contact email; guessing a
  six character code is not enough.
- **The console is gated by a token.** Officer actions need a token minted from the
  passcode, and every token expires after 12 hours.
- **Guessing is throttled.** Eight failed passcode attempts inside 15 minutes locks
  the console out until the window passes.
- **Everything at the door is logged** in `public.hrr_audit`.

The anon key is public by design — the same pattern CyberVT already uses for the
meeting check-in on cybervt.org. It carries no authority on its own.

---

## 6. Console reference

| Action | What it does | SQL |
| --- | --- | --- |
| Check in | Marks the crew as in the room and starts the clock | `hrr_check_in` |
| Check out | Ends the session for that crew | `hrr_check_out` |
| No show | Releases the table for the next crew in line | `hrr_mark_no_show` |
| Move | Moves a crew to another session, lowest free table | `hrr_move_slot` |
| Set table | Moves a crew to a specific table number | `hrr_set_table` |
| Open / close | Opens or closes sign-ups for a session | `hrr_admin_update_slot` |
| Tables | Changes how many tables a session runs | `hrr_admin_update_slot` |
| Note | Leaves a note shown on the sign-up page | `hrr_admin_update_slot` |
| CSV | Downloads the day's roster | — |

The console token is kept in `sessionStorage`, so it disappears when the browser tab
closes. Queued actions live in `localStorage` under `summitctf_hrr_pending_actions`.

---

## 7. Offline behaviour

The room itself has no internet, but the door laptop might lose the venue wifi.

- If the browser is offline when you click an action, it is **queued** in
  `localStorage` and a notice tells you so.
- When the connection comes back, the queue is replayed automatically and the console
  reports "Queued actions synced".
- Queued actions carry the token they were created with. If that token expires before
  the replay, the action fails and stays queued — sign in again and it will be retried.
- The **public sign-up page needs a live connection**; it has no offline queue.

---

## 8. Demo mode

`NEXT_PUBLIC_HRR_MOCK=true` swaps the whole backend for a local-storage stand-in
(`src/lib/hrr/mock.ts`). The sign-up page and the console both show a blue "Demo mode"
banner.

- Any passcode of four or more characters signs in.
- Bookings live only in the browser that made them.
- Sessions, rules, and validation match the real thing (including lowest-free-table
  assignment, duplicate-email rejection, and the capacity limit).

Use it to demo the flow or to build UI without touching the real roster. Never ship a
build with it switched on.

```bash
NEXT_PUBLIC_HRR_MOCK=true npx next build && npx next export
```

---

## 9. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| "Sign-ups are not open yet — the High Roller Room has not been set up." | The migration has not been applied, or the build points at the wrong project | Apply `supabase/migrations/0001_high_roller_room.sql`; check `NEXT_PUBLIC_SUPABASE_URL` |
| "The console passcode has not been set yet." | `hrr_set_passcode` has never been run | Run `select public.hrr_set_passcode('…');` |
| "Console session expired." | The 12 hour token ran out, or the passcode was rotated | Sign in again |
| Console refuses the passcode but it is right | 8 failed attempts in 15 minutes | Wait out the window, or delete the recent rows from `hrr_login_attempts` |
| "That session is full." | Every table is taken | Close the session, or raise `tables_count` if there are more stations |
| A session does not show on the sign-up page | The session is closed, or it was never seeded | Open it in the console, or insert it into `hrr_slots` |
| Times look wrong on a laptop in another timezone | Session times are event-local (`America/New_York`) | Nothing to fix — they are converted in the browser |
| The door sheet does not match the roster | `src/config.ts` and the database drifted | Update `slotTimes` in `src/config.ts`, redeploy |

---

## 10. Where things live

```
supabase/migrations/0001_high_roller_room.sql   schema, RLS, RPCs, seeded sessions
src/config.ts                                    theme, room rules, session plan
src/lib/supabase.ts                              Supabase client (anon key)
src/lib/hrr/api.ts                               API layer over the RPCs
src/lib/hrr/mock.ts                              local-storage demo backend
src/lib/hrr/time.ts                              event-local time handling
src/lib/hrr/types.ts                             shared types
pages/high-roller/index.tsx                      public sign-up
pages/high-roller/admin.tsx                      door console
pages/high-roller/door.tsx                       printable door sheet
components/high-roller/                          shared UI pieces
docs/high-roller-room.md                         this file
```
