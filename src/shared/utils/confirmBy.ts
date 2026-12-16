/** "08:00 AM" in the viewer's local time, from an ISO timestamp. Adds the day when it isn't today. */
export function formatConfirmBy(iso: string): string {
    const d = new Date(iso);
    const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === new Date().toDateString()) return time;
    return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${time}`;
}

/** Doctor's side: "Confirm by 08:00 AM". */
export function doctorConfirmHint(confirmBy?: string | null): string | null {
    return confirmBy ? `Confirm by ${formatConfirmBy(confirmBy)}` : null;
}

/** Patient's side: "Waiting for Dr X to confirm (by 08:00 AM)". */
export function patientConfirmHint(doctorName: string, confirmBy?: string | null): string {
    return confirmBy
        ? `Waiting for ${doctorName} to confirm (by ${formatConfirmBy(confirmBy)})`
        : `Waiting for ${doctorName} to confirm`;
}
