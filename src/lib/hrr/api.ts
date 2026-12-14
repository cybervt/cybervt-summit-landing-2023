// eslint-disable-next-line unicorn/prefer-node-protocol
import process from 'process';
import {getSupabase} from '../supabase';
import {highRollerRoom} from '../../config';
import {AdminAction, ApiResult, BookSeatInput, HrBooking, HrSlot, HrSlotWithRoster, HrSignup} from './types';
import {mockBackend} from './mock';

/**
 * The High Roller Room API.
 *
 * Everything is reached over PostgREST (Supabase) from the browser — there is no
 * Next.js server because the site is a static export. All authorization is enforced
 * in Postgres: the public functions are limited to what a competitor needs, and
 * every admin action is gated on a session token minted from the console passcode.
 */

/** Set NEXT_PUBLIC_HRR_MOCK=true to run the whole thing against local storage. */
export const mockMode = process.env.NEXT_PUBLIC_HRR_MOCK === 'true';

type RawSlot = {
	id: string;
	day: string;
	start_time: string;
	duration_minutes: number;
	tables_count: number;
	is_open: boolean;
	notes: string | null;
	taken_tables: number[] | null;
	signups?: RawSignup[];
};

type RawSignup = {
	id: string;
	slot_id: string;
	table_no: number;
	team_name: string;
	affiliation: string | null;
	contact_email: string;
	members: string[] | string | null;
	status: HrSignup['status'];
	confirmation_code: string;
	notes: string | null;
	created_at: string;
	checked_in_at: string | null;
	checked_out_at: string | null;
};

function normalizeMembers(members: RawSignup['members']): string[] {
	if (Array.isArray(members)) {
		return members.map(String);
	}

	if (typeof members === 'string') {
		try {
			const parsed = JSON.parse(members) as unknown;
			if (Array.isArray(parsed)) {
				return parsed.map(String);
			}
		} catch {
			return [];
		}
	}

	return [];
}

function mapSlot(row: RawSlot): HrSlot {
	return {
		id: row.id,
		day: row.day,
		startTime: String(row.start_time).slice(0, 5),
		durationMinutes: Number(row.duration_minutes),
		tablesCount: Number(row.tables_count),
		isOpen: Boolean(row.is_open),
		notes: row.notes,
		takenTables: (row.taken_tables ?? []).map(Number),
	};
}

function mapSignup(row: RawSignup): HrSignup {
	return {
		id: row.id,
		slotId: row.slot_id,
		tableNo: Number(row.table_no),
		teamName: row.team_name,
		affiliation: row.affiliation,
		contactEmail: row.contact_email,
		members: normalizeMembers(row.members),
		status: row.status,
		confirmationCode: row.confirmation_code,
		notes: row.notes,
		createdAt: row.created_at,
		checkedInAt: row.checked_in_at,
		checkedOutAt: row.checked_out_at,
	};
}

function mapBooking(payload: Record<string, unknown>): HrBooking {
	return {
		confirmationCode: String(payload.confirmation_code ?? payload.code ?? ''),
		slotId: String(payload.slot_id ?? ''),
		tableNo: Number(payload.table_no ?? 0),
		day: String(payload.day ?? ''),
		startTime: String(payload.start_time ?? '').slice(0, 5),
		durationMinutes: Number(payload.duration_minutes ?? highRollerRoom.slotDurationMinutes),
		teamName: String(payload.team_name ?? ''),
		affiliation: (payload.affiliation as string | null) ?? null,
		contactEmail: String(payload.contact_email ?? ''),
		members: normalizeMembers(payload.members as RawSignup['members']),
		status: (payload.status as HrSignup['status']) ?? 'booked',
		notes: (payload.notes as string | null) ?? null,
		createdAt: String(payload.created_at ?? new Date().toISOString()),
		checkedInAt: (payload.checked_in_at as string | null) ?? null,
		checkedOutAt: (payload.checked_out_at as string | null) ?? null,
	};
}

/** Turn a PostgRPC failure into something a competitor can act on. */
function explainError(error: {message?: string; code?: string} | null): string {
	const message = error?.message ?? '';
	const code = error?.code ?? '';

	// The migration has not been applied to the project yet.
	if (
		code === '42883'
		|| code === 'PGRST202'
		|| code === 'PGRST205'
		|| message.includes('does not exist')
		|| message.includes('schema cache')
		|| message.includes('not found in the schema')
	) {
		return 'Sign-ups are not open yet — the High Roller Room has not been set up.';
	}

	if (code === '42501' || message.includes('permission denied')) {
		return 'You are not allowed to do that.';
	}

	return message || 'Something went wrong. Try again, or ask a CyberVT officer.';
}

async function callRpc(name: string, args: Record<string, unknown>): Promise<ApiResult<unknown>> {
	const response = await getSupabase().rpc(name, args);
	const error = response.error as {message?: string; code?: string} | null;

	if (error) {
		return {ok: false, error: explainError(error)};
	}

	return {ok: true, data: response.data as unknown};
}

/** Public: the session list with the tables that are already taken. */
export async function listSlots(): Promise<ApiResult<HrSlot[]>> {
	if (mockMode) {
		return mockBackend.listSlots();
	}

	const response = await getSupabase().from('hrr_slot_availability').select('*');
	const error = response.error as {message?: string; code?: string} | null;

	if (error) {
		return {ok: false, error: explainError(error)};
	}

	const slots = ((response.data ?? []) as RawSlot[]).map(row => mapSlot(row));
	slots.sort((a, b) => a.day.localeCompare(b.day) || a.startTime.localeCompare(b.startTime));

	return {ok: true, data: slots};
}

/** Public: claim a seat at a table in a session. */
export async function bookSeat(input: BookSeatInput): Promise<ApiResult<HrBooking>> {
	if (mockMode) {
		return mockBackend.bookSeat(input);
	}

	const result = await callRpc('hrr_book_slot', {
		p_slot_id: input.slotId,
		p_team_name: input.teamName,
		p_contact_email: input.contactEmail,
		p_members: input.members,
		p_affiliation: input.affiliation || null,
		p_notes: input.notes || null,
	});

	if (!result.ok) {
		return {ok: false, error: result.error};
	}

	const payload = (result.data ?? {}) as Record<string, unknown>;

	if (payload.ok === false) {
		return {ok: false, error: String(payload.error ?? 'That seat is not available.')};
	}

	return {ok: true, data: mapBooking({...payload, confirmation_code: payload.code})};
}

/** Public: look up your own booking with the confirmation code + email. */
export async function lookupBooking(code: string, email: string): Promise<ApiResult<HrBooking | null>> {
	if (mockMode) {
		return mockBackend.lookupBooking(code, email);
	}

	const result = await callRpc('hrr_get_booking', {p_code: code.trim().toUpperCase(), p_email: email.trim().toLowerCase()});

	if (!result.ok) {
		return {ok: false, error: result.error};
	}

	const payload = (result.data ?? null) as Record<string, unknown> | null;

	if (!payload || payload.ok === false) {
		return {ok: true, data: null};
	}

	return {ok: true, data: mapBooking(payload)};
}

/** Public: give up your seat. */
export async function cancelBooking(code: string, email: string): Promise<ApiResult<undefined>> {
	if (mockMode) {
		return mockBackend.cancelBooking(code, email);
	}

	const result = await callRpc('hrr_cancel_booking', {p_code: code.trim().toUpperCase(), p_email: email.trim().toLowerCase()});

	if (!result.ok) {
		return {ok: false, error: result.error};
	}

	const payload = (result.data ?? {}) as Record<string, unknown>;

	if (payload.ok === false) {
		return {ok: false, error: String(payload.error ?? 'Could not cancel that booking.')};
	}

	return {ok: true, data: null};
}

/** Admin: exchange the console passcode for a session token. */
export async function adminLogin(passcode: string, actor: string): Promise<ApiResult<{token: string; actor: string}>> {
	if (mockMode) {
		return mockBackend.adminLogin(passcode, actor);
	}

	const result = await callRpc('hrr_admin_login', {p_passcode: passcode, p_actor: actor.trim() || 'officer'});

	if (!result.ok) {
		return {ok: false, error: result.error};
	}

	const payload = (result.data ?? {}) as Record<string, unknown>;

	if (payload.ok === false) {
		return {ok: false, error: String(payload.error ?? 'Invalid passcode.')};
	}

	return {ok: true, data: {token: String(payload.token), actor: String(payload.actor ?? 'officer')}};
}

/** Admin: the roster for a day. */
export async function adminRoster(token: string, day: string): Promise<ApiResult<HrSlotWithRoster[]>> {
	if (mockMode) {
		return mockBackend.adminRoster(token, day);
	}

	const result = await callRpc('hrr_admin_roster', {p_token: token, p_day: day});

	if (!result.ok) {
		return {ok: false, error: result.error};
	}

	const payload = (result.data ?? {}) as Record<string, unknown>;

	if (payload.ok === false) {
		return {ok: false, error: String(payload.error ?? 'Console session expired.')};
	}

	const slots = ((payload.slots ?? []) as RawSlot[]).map(slot => ({
		...mapSlot(slot),
		signups: ((slot.signups ?? [])).map(row => mapSignup(row)),
	}));

	return {ok: true, data: slots};
}

/** Admin: open or close a session, change its table count, or leave a note. */
export async function adminUpdateSlot(
	token: string,
	slotId: string,
	changes: {isOpen?: boolean; tablesCount?: number; notes?: string},
): Promise<ApiResult<undefined>> {
	if (mockMode) {
		return mockBackend.adminUpdateSlot(token, slotId, changes);
	}

	const result = await callRpc('hrr_admin_update_slot', {
		p_token: token,
		p_slot_id: slotId,
		p_is_open: changes.isOpen ?? null,
		p_tables_count: changes.tablesCount ?? null,
		p_notes: changes.notes ?? null,
	});

	if (!result.ok) {
		return {ok: false, error: result.error};
	}

	const payload = (result.data ?? {}) as Record<string, unknown>;

	if (payload.ok === false) {
		return {ok: false, error: String(payload.error ?? 'That action failed.')};
	}

	return {ok: true, data: null};
}

/** Admin: check in, check out, no-show, move, or reassign a table. */
export async function adminAction(token: string, action: AdminAction): Promise<ApiResult<undefined>> {
	if (mockMode) {
		return mockBackend.adminAction(token, action);
	}

	let rpc = 'hrr_check_in';
	let args: Record<string, unknown> = {p_token: token, p_signup_id: action.signupId};

	switch (action.kind) {
		case 'check_in': {
			rpc = 'hrr_check_in';
			args = {p_token: token, p_signup_id: action.signupId};
			break;
		}

		case 'check_out': {
			rpc = 'hrr_check_out';
			args = {p_token: token, p_signup_id: action.signupId};
			break;
		}

		case 'no_show': {
			rpc = 'hrr_mark_no_show';
			args = {p_token: token, p_signup_id: action.signupId};
			break;
		}

		case 'move': {
			rpc = 'hrr_move_slot';
			args = {p_token: token, p_signup_id: action.signupId, p_slot_id: action.slotId};
			break;
		}

		case 'set_table': {
			rpc = 'hrr_set_table';
			args = {p_token: token, p_signup_id: action.signupId, p_table_no: action.tableNo};
			break;
		}

		default: {
			return {ok: false, error: 'That action is not supported.'};
		}
	}

	const result = await callRpc(rpc, args);

	if (!result.ok) {
		return {ok: false, error: result.error};
	}

	const payload = (result.data ?? {}) as Record<string, unknown>;

	if (payload.ok === false) {
		return {ok: false, error: String(payload.error ?? 'That action failed.')};
	}

	return {ok: true, data: null};
}
