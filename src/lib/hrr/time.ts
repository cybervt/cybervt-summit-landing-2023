import {eventTimeZone} from '../../config';

/** Offset (ms) of a timezone from UTC at a given instant */
function zoneOffsetMs(date: Date, timeZone: string): number {
	const formatter = new Intl.DateTimeFormat('en-US', {
		timeZone,
		hour12: false,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
	});

	const parts = formatter.formatToParts(date);
	const values: Record<string, string> = {};
	for (const part of parts) {
		values[part.type] = part.value;
	}

	const asUtc = Date.UTC(
		Number(values.year),
		Number(values.month) - 1,
		Number(values.day),
		Number(values.hour) % 24,
		Number(values.minute),
		Number(values.second),
	);

	return asUtc - date.getTime();
}

/**
 * Convert an event-local wall clock time (e.g. 2027-03-20 at 11:00 in New York)
 * into a real instant. Everything the house runs on is event-local, so this keeps
 * the countdowns correct regardless of where a laptop is sitting.
 */
export function zonedToUtc(dayIso: string, hhmm: string): Date {
	const [year, month, day] = dayIso.split('-').map(Number);
	const [hours, minutes] = hhmm.split(':').map(Number);
	const guess = Date.UTC(year, month - 1, day, hours, minutes);
	const offset = zoneOffsetMs(new Date(guess), eventTimeZone);
	const corrected = guess - offset;
	const refined = zoneOffsetMs(new Date(corrected), eventTimeZone);

	return new Date(guess - refined);
}

/** 11:00 + 45m -> 11:45am */
export function endOfSession(startTime: string, durationMinutes: number): string {
	const [hours, minutes] = startTime.split(':').map(Number);
	const total = (hours * 60) + minutes + durationMinutes;
	const display = Math.floor(total / 60) % 24;
	const rest = total % 60;
	const suffix = display >= 12 ? 'pm' : 'am';
	const clock = display % 12 === 0 ? 12 : display % 12;

	return `${clock}:${String(rest).padStart(2, '0')}${suffix}`;
}

/** 11:00 -> 11:00am */
export function formatClock(hhmm: string): string {
	const [hours, minutes] = hhmm.split(':').map(Number);
	const suffix = hours >= 12 ? 'pm' : 'am';
	const display = hours % 12 === 0 ? 12 : hours % 12;

	return `${display}:${String(minutes).padStart(2, '0')}${suffix}`;
}

/** 45 -> 45m */
export function formatDuration(minutes: number): string {
	if (minutes < 60) {
		return `${minutes}m`;
	}

	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;

	return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

/** Countdown as mm:ss */
export function formatCountdown(ms: number): string {
	const total = Math.max(0, Math.floor(ms / 1000));
	const minutes = Math.floor(total / 60);
	const seconds = total % 60;

	return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Long form date for a session, e.g. Saturday, March 20, 2027 */
export function formatSlotDay(dayIso: string, pretty: string): string {
	return pretty;
}

/** Does the given instant fall inside a session? */
export function isWithinSlot(start: Date, end: Date, now: Date): boolean {
	return now.getTime() >= start.getTime() && now.getTime() < end.getTime();
}
