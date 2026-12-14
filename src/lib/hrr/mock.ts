import {highRollerRoom} from '../../config';
import {AdminAction, ApiResult, BookSeatInput, HrBooking, HrSlot, HrSlotWithRoster, HrSignup} from './types';

/**
 * A local-storage backed stand-in for the Postgres API.
 *
 * It exists so the pages can be demoed (and the UI built) before the migration has
 * been applied to the Supabase project. Turn it on with NEXT_PUBLIC_HRR_MOCK=true.
 */

const storageKey = 'hrr_mock_state';
const mockToken = 'mock-console-token';

type MockState = {signups: HrSignup[]};

function slotId(day: string, startTime: string): string {
	return `${day}T${startTime}`;
}

/** Seed the session list straight from the house config. */
function buildSlots(): HrSlot[] {
	const slots: HrSlot[] = [];

	for (const day of highRollerRoom.days) {
		for (const time of day.slotTimes) {
			slots.push({
				id: slotId(day.date, time),
				day: day.date,
				startTime: time,
				durationMinutes: highRollerRoom.slotDurationMinutes,
				tablesCount: highRollerRoom.tablesPerSlot,
				isOpen: true,
				notes: null,
				takenTables: [],
			});
		}
	}

	return slots;
}

function readState(): MockState {
	if (typeof window === 'undefined') {
		return {signups: []};
	}

	try {
		const raw = window.localStorage.getItem(storageKey);
		if (raw) {
			return JSON.parse(raw) as MockState;
		}
	} catch {
		// Fall through to a fresh state
	}

	return {signups: []};
}

function writeState(state: MockState): void {
	if (typeof window === 'undefined') {
		return;
	}

	window.localStorage.setItem(storageKey, JSON.stringify(state));
}

function randomCode(): string {
	const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
	let code = '';

	for (let index = 0; index < 6; index++) {
		code += chars.charAt(Math.floor(Math.random() * chars.length));
	}

	return code;
}

function bookingOf(signup: HrSignup, slot: HrSlot): HrBooking {
	return {
		confirmationCode: signup.confirmationCode,
		slotId: signup.slotId,
		tableNo: signup.tableNo,
		day: slot.day,
		startTime: slot.startTime,
		durationMinutes: slot.durationMinutes,
		teamName: signup.teamName,
		affiliation: signup.affiliation,
		contactEmail: signup.contactEmail,
		members: signup.members,
		status: signup.status,
		notes: signup.notes,
		createdAt: signup.createdAt,
		checkedInAt: signup.checkedInAt,
		checkedOutAt: signup.checkedOutAt,
	};
}

export const mockBackend = {
	async listSlots(): Promise<ApiResult<HrSlot[]>> {
		const state = readState();
		const slots = buildSlots().map(slot => ({
			...slot,
			takenTables: state.signups
				.filter(signup => signup.slotId === slot.id && signup.status !== 'cancelled')
				.map(signup => signup.tableNo),
		}));

		return {ok: true, data: slots};
	},

	async bookSeat(input: BookSeatInput): Promise<ApiResult<HrBooking>> {
		// The same checks the Postgres function makes, so the demo behaves like the real thing.
		if (input.teamName.trim().length < 2) {
			return {ok: false, error: 'Enter a crew name.'};
		}

		if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.contactEmail.trim())) {
			return {ok: false, error: 'Enter a valid contact email.'};
		}

		const members = input.members.map(member => member.trim()).filter(Boolean);
		if (members.length === 0 || members.length > 4) {
			return {ok: false, error: 'A crew must have between 1 and 4 members.'};
		}

		const state = readState();
		const slot = buildSlots().find(candidate => candidate.id === input.slotId);

		if (!slot) {
			return {ok: false, error: 'That session no longer exists.'};
		}

		const taken = state.signups.filter(signup => signup.slotId === slot.id && signup.status !== 'cancelled');
		if (taken.length >= slot.tablesCount) {
			return {ok: false, error: 'That session is full.'};
		}

		const email = input.contactEmail.trim().toLowerCase();
		if (taken.some(signup => signup.contactEmail === email)) {
			return {ok: false, error: 'That email already holds a seat in this session.'};
		}

		const used = new Set(taken.map(signup => signup.tableNo));
		let tableNo = 1;
		while (used.has(tableNo) && tableNo <= slot.tablesCount) {
			tableNo++;
		}

		const code = randomCode();
		const signup: HrSignup = {
			id: `mock-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
			slotId: slot.id,
			tableNo,
			teamName: input.teamName.trim(),
			affiliation: input.affiliation.trim() || null,
			contactEmail: email,
			members,
			status: 'booked',
			confirmationCode: code,
			notes: input.notes.trim() || null,
			createdAt: new Date().toISOString(),
			checkedInAt: null,
			checkedOutAt: null,
		};

		state.signups.push(signup);
		writeState(state);

		return {ok: true, data: bookingOf(signup, slot)};
	},

	async lookupBooking(code: string, email: string): Promise<ApiResult<HrBooking | null>> {
		const state = readState();
		const signup = state.signups.find(candidate => candidate.confirmationCode === code.trim().toUpperCase()
			&& candidate.contactEmail === email.trim().toLowerCase());

		if (!signup) {
			return {ok: true, data: null};
		}

		const slot = buildSlots().find(candidate => candidate.id === signup.slotId);

		return {ok: true, data: slot ? bookingOf(signup, slot) : null};
	},

	async cancelBooking(code: string, email: string): Promise<ApiResult<undefined>> {
		const state = readState();
		const signup = state.signups.find(candidate => candidate.confirmationCode === code.trim().toUpperCase()
			&& candidate.contactEmail === email.trim().toLowerCase());

		if (!signup) {
			return {ok: false, error: 'No booking matches that code and email.'};
		}

		signup.status = 'cancelled';
		writeState(state);

		return {ok: true, data: null};
	},

	async adminLogin(passcode: string, actor: string): Promise<ApiResult<{token: string; actor: string}>> {
		if (passcode.trim().length < 4) {
			return {ok: false, error: 'Invalid passcode.'};
		}

		return {ok: true, data: {token: mockToken, actor: actor.trim() || 'officer'}};
	},

	async adminRoster(token: string, day: string): Promise<ApiResult<HrSlotWithRoster[]>> {
		if (token !== mockToken) {
			return {ok: false, error: 'Console session expired.'};
		}

		const state = readState();
		const slots = buildSlots()
			.filter(slot => slot.day === day)
			.map(slot => {
				const signups = state.signups.filter(signup => signup.slotId === slot.id && signup.status !== 'cancelled');
				return {
					...slot,
					takenTables: signups.map(signup => signup.tableNo),
					signups,
				};
			});

		return {ok: true, data: slots};
	},

	async adminUpdateSlot(
		token: string,
		slotId: string,
		changes: {isOpen?: boolean; tablesCount?: number; notes?: string},
	): Promise<ApiResult<undefined>> {
		if (token !== mockToken) {
			return {ok: false, error: 'Console session expired.'};
		}

		// The mock keeps slot settings in memory only, so nothing to persist here.
		void slotId;
		void changes;

		return {ok: true, data: null};
	},

	async adminAction(token: string, action: AdminAction): Promise<ApiResult<undefined>> {
		if (token !== mockToken) {
			return {ok: false, error: 'Console session expired.'};
		}

		const state = readState();
		const signup = state.signups.find(candidate => candidate.id === action.signupId);

		if (!signup) {
			return {ok: false, error: 'That booking is gone.'};
		}

		const now = new Date().toISOString();

		switch (action.kind) {
			case 'check_in': {
				signup.status = 'checked_in';
				signup.checkedInAt = now;
				break;
			}

			case 'check_out': {
				signup.status = 'checked_out';
				signup.checkedOutAt = now;
				break;
			}

			case 'no_show': {
				signup.status = 'no_show';
				break;
			}

			case 'move': {
				const target = buildSlots().find(slot => slot.id === action.slotId);
				if (!target) {
					return {ok: false, error: 'That session no longer exists.'};
				}

				const taken = state.signups.filter(candidate => candidate.slotId === target.id
					&& candidate.status !== 'cancelled'
					&& candidate.id !== signup.id);
				if (taken.length >= target.tablesCount) {
					return {ok: false, error: 'That session is full.'};
				}

				const used = new Set(taken.map(candidate => candidate.tableNo));
				let tableNo = 1;
				while (used.has(tableNo) && tableNo <= target.tablesCount) {
					tableNo++;
				}

				signup.slotId = target.id;
				signup.tableNo = tableNo;
				signup.status = 'booked';
				break;
			}

			case 'set_table': {
				const slot = buildSlots().find(candidate => candidate.id === signup.slotId);
				const clash = state.signups.find(candidate => candidate.slotId === signup.slotId
					&& candidate.tableNo === action.tableNo
					&& candidate.status !== 'cancelled'
					&& candidate.id !== signup.id);
				if (!slot || clash) {
					return {ok: false, error: 'That table is taken.'};
				}

				signup.tableNo = action.tableNo;
				break;
			}

			default: {
				return {ok: false, error: 'That action is not supported.'};
			}
		}

		writeState(state);

		return {ok: true, data: null};
	},
};
