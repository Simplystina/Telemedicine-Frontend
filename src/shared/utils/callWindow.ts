export const CALL_OPENS_MINUTES_BEFORE = 30;
export const CALL_NOT_YET_HINT = `Available ${CALL_OPENS_MINUTES_BEFORE} minutes before the appointment`;

/** True once the appointment is within CALL_OPENS_MINUTES_BEFORE minutes of starting (or already started). */
export function canJoinCall(date: string, startTime: string): boolean {
    try {
        const normalizedDate = date.includes('T') ? date.split('T')[0] : date;
        const normalizedTime = startTime.split(':').slice(0, 2).join(':');
        const start = new Date(`${normalizedDate}T${normalizedTime}:00`);
        if (isNaN(start.getTime())) return false;
        return Date.now() >= start.getTime() - CALL_OPENS_MINUTES_BEFORE * 60 * 1000;
    } catch {
        return false;
    }
}
