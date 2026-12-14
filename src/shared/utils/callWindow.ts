/** Used only when the server did not send opensAt/closesAt. Must match the server's 30-minute rule. */
export const CALL_OPENS_MINUTES_BEFORE = 30;
export const CALL_NOT_YET_HINT = `Available ${CALL_OPENS_MINUTES_BEFORE} minutes before the appointment`;

interface CallWindowSource {
    date: string;
    startTime: string;
    opensAt?: string;
    closesAt?: string;
}

/** True while the call window is open. Follows the server's opensAt/closesAt, falling back to the start time. */
export function isCallOpen(appt: CallWindowSource, now: number = Date.now()): boolean {
    if (appt.opensAt) {
        const opens = Date.parse(appt.opensAt);
        const closes = appt.closesAt ? Date.parse(appt.closesAt) : Infinity;
        if (!Number.isNaN(opens)) return now >= opens && now <= closes;
    }
    return canJoinCall(appt.date, appt.startTime, now);
}

/** Fallback when the server sent no window: opens 30 minutes before the start. */
export function canJoinCall(date: string, startTime: string, now: number = Date.now()): boolean {
    try {
        const normalizedDate = date.includes('T') ? date.split('T')[0] : date;
        const normalizedTime = startTime.split(':').slice(0, 2).join(':');
        const start = new Date(`${normalizedDate}T${normalizedTime}:00`);
        if (isNaN(start.getTime())) return false;
        return now >= start.getTime() - CALL_OPENS_MINUTES_BEFORE * 60 * 1000;
    } catch {
        return false;
    }
}

/** Tooltip for a disabled Join button: not open yet, or already closed. */
export function callHint(appt: CallWindowSource, now: number = Date.now()): string {
    if (appt.closesAt) {
        const closes = Date.parse(appt.closesAt);
        if (!Number.isNaN(closes) && now > closes) return 'The call window for this appointment has closed';
    }
    return CALL_NOT_YET_HINT;
}
