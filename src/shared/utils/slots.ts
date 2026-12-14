import type { AvailabilitySlot } from "@/types";

/** "02:30 PM" -> "14:30" */
export function to24h(time12: string): string {
    const [timePart, period] = time12.split(' ');
    const [h, minutes] = timePart.split(':').map(Number);
    let hours = h;
    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

/** "14:30" -> "02:30 PM" */
export function to12h(time24: string): string {
    const [h, m] = time24.split(':').map(Number);
    const period = h < 12 ? 'AM' : 'PM';
    const h12 = h % 12 || 12;
    return `${h12.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} ${period}`;
}

export function addMinutes(time24: string, mins: number): string {
    const [h, m] = time24.split(':').map(Number);
    const total = h * 60 + m + mins;
    return `${Math.floor(total / 60).toString().padStart(2, '0')}:${(total % 60).toString().padStart(2, '0')}`;
}

/** The 30-minute start times (as "hh:mm AM/PM") a doctor offers on a weekday, from their availability. */
export function getSlotsForDay(slots: AvailabilitySlot[], dayOfWeek: number): string[] {
    const seen = new Set<string>();
    return slots
        .filter(s => s.dayOfWeek === dayOfWeek)
        .flatMap(s => {
            const times: string[] = [];
            let cur = s.startTime;
            while (cur < s.endTime) {
                times.push(to12h(cur));
                cur = addMinutes(cur, 30);
            }
            return times;
        })
        .filter(t => {
            if (seen.has(t)) return false;
            seen.add(t);
            return true;
        });
}

/** Local calendar date as YYYY-MM-DD (matches the server's clinic-date strings for the user's own day). */
export function toIsoDate(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
