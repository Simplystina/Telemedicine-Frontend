export type NotificationType =
    | 'appointment_booked'
    | 'appointment_confirmed'
    | 'appointment_cancelled'
    | 'appointment_rescheduled'
    | 'appointment_reminder_24h'
    | 'appointment_reminder_1h'
    | 'appointment_expired'
    | 'appointment_scheduled_by_doctor'
    | 'doctor_verified'
    | 'doctor_suspended'
    | 'doctor_pending';

export interface AppNotification {
    id: number;
    userId: number;
    type: NotificationType;
    title: string;
    body: string;
    data: { appointmentId?: number; scheduledAt?: string; status?: string } | null;
    readAt: string | null;
    createdAt: string;
}
