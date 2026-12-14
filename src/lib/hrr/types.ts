/** Status of a High Roller Room seat */
export type HrStatus = 'booked' | 'checked_in' | 'checked_out' | 'no_show' | 'cancelled';

/** A crew that holds a seat in a session */
export type HrSignup = {
	id: string;
	slotId: string;
	tableNo: number;
	teamName: string;
	affiliation: string | null;
	contactEmail: string;
	members: string[];
	status: HrStatus;
	confirmationCode: string;
	notes: string | null;
	createdAt: string;
	checkedInAt: string | null;
	checkedOutAt: string | null;
};

/** A 45-minute session, with one table per crew */
export type HrSlot = {
	id: string;
	day: string;
	startTime: string;
	durationMinutes: number;
	tablesCount: number;
	isOpen: boolean;
	notes: string | null;
	/** Table numbers that are already taken */
	takenTables: number[];
};

/** A slot plus the crews holding a seat in it (admin view) */
export type HrSlotWithRoster = HrSlot & {signups: HrSignup[]};

/** What a crew submits when claiming a seat */
export type BookSeatInput = {
	slotId: string;
	teamName: string;
	affiliation: string;
	contactEmail: string;
	members: string[];
	notes: string;
};

/** The confirmation handed back to a crew */
export type HrBooking = {
	confirmationCode: string;
	slotId: string;
	tableNo: number;
	day: string;
	startTime: string;
	durationMinutes: number;
	teamName: string;
	affiliation: string | null;
	contactEmail: string;
	members: string[];
	status: HrStatus;
	notes: string | null;
	createdAt: string;
	checkedInAt: string | null;
	checkedOutAt: string | null;
};

export type ApiResult<T> = {
	ok: boolean;
	data?: T | null;
	error?: string;
};

/** Admin console actions */
export type AdminAction =
	| {kind: 'check_in'; signupId: string}
	| {kind: 'check_out'; signupId: string}
	| {kind: 'no_show'; signupId: string}
	| {kind: 'move'; signupId: string; slotId: string}
	| {kind: 'set_table'; signupId: string; tableNo: number};
