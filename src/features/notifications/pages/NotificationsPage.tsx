import { useNavigate } from 'react-router-dom';
import { FiBell, FiCalendar, FiCheck, FiClock, FiXCircle } from 'react-icons/fi';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import PushSettingsRow from '../components/PushSettingsRow';
import { useMarkAllRead, useMarkRead, useNotifications } from '../hooks';
import type { AppNotification, NotificationType } from '../types';

const typeConfig: Record<NotificationType, { icon: React.ElementType; color: string; bg: string }> = {
    appointment_booked: { icon: FiCalendar, color: 'text-primary-600', bg: 'bg-primary-50' },
    appointment_confirmed: { icon: FiCheck, color: 'text-green-600', bg: 'bg-green-50' },
    appointment_cancelled: { icon: FiXCircle, color: 'text-red-600', bg: 'bg-red-50' },
    appointment_rescheduled: { icon: FiCalendar, color: 'text-amber-600', bg: 'bg-amber-50' },
    appointment_reminder_24h: { icon: FiClock, color: 'text-primary-600', bg: 'bg-primary-50' },
    appointment_reminder_1h: { icon: FiClock, color: 'text-amber-600', bg: 'bg-amber-50' },
    appointment_expired: { icon: FiXCircle, color: 'text-neutral-500', bg: 'bg-neutral-100' },
    appointment_scheduled_by_doctor: { icon: FiCalendar, color: 'text-primary-600', bg: 'bg-primary-50' },
    doctor_verified: { icon: FiCheck, color: 'text-green-600', bg: 'bg-green-50' },
    doctor_suspended: { icon: FiXCircle, color: 'text-red-600', bg: 'bg-red-50' },
    doctor_pending: { icon: FiClock, color: 'text-amber-600', bg: 'bg-amber-50' },
};

function formatWhen(iso?: string) {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

function timeAgo(iso: string) {
    const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins} min ago`;
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return `${hrs} hr ago`;
    const days = Math.round(hrs / 24);
    return days < 7 ? `${days} day${days > 1 ? 's' : ''} ago` : new Date(iso).toLocaleDateString();
}

/** Shared notifications list for patients and doctors. */
export default function NotificationsPage() {
    const role = useAuthStore((s) => s.user?.role);
    const navigate = useNavigate();
    const { data: notifs = [], isLoading, isError } = useNotifications();
    const markRead = useMarkRead();
    const markAll = useMarkAllRead();

    const unread = notifs.filter((n) => !n.readAt).length;
    const appointmentsPath = role === 'doctor' ? '/doctor/appointments' : '/patient/appointments';

    const open = (n: AppNotification) => {
        if (!n.readAt) markRead.mutate(n.id);
        navigate(n.type.startsWith('doctor_') ? '/doctor' : appointmentsPath);
    };

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-archivo font-bold text-neutral-900 mb-1">Notifications</h1>
                    <p className="text-neutral-600 font-poppins text-sm">
                        {unread > 0 ? `You have ${unread} unread notification${unread > 1 ? 's' : ''}.` : "You're all caught up!"}
                    </p>
                </div>
                {unread > 0 && (
                    <button
                        onClick={() => markAll.mutate()}
                        disabled={markAll.isPending}
                        className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-white border border-neutral-200 font-poppins text-sm font-semibold text-neutral-600 hover:bg-neutral-50 transition-colors disabled:opacity-60"
                    >
                        <FiCheck className="w-4 h-4" />
                        <span>Mark all read</span>
                    </button>
                )}
            </div>

            <PushSettingsRow />

            <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
                {isLoading ? (
                    <p className="p-12 text-center font-poppins text-neutral-500">Loading…</p>
                ) : isError ? (
                    <p className="p-12 text-center font-poppins text-neutral-500">Could not load notifications. Please try again.</p>
                ) : notifs.length === 0 ? (
                    <div className="p-12 text-center">
                        <FiBell className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                        <p className="font-poppins text-neutral-500">No notifications yet.</p>
                    </div>
                ) : (
                    <ul className="divide-y divide-neutral-100">
                        {notifs.map((n) => {
                            const cfg = typeConfig[n.type] ?? { icon: FiBell, color: 'text-amber-600', bg: 'bg-amber-50' };
                            const Icon = cfg.icon;
                            const when = formatWhen(n.data?.scheduledAt);
                            return (
                                <li key={n.id}>
                                    <button
                                        type="button"
                                        onClick={() => open(n)}
                                        className={`flex w-full items-start gap-4 p-5 text-left transition-colors ${!n.readAt ? 'bg-primary-50/30 hover:bg-primary-50/60' : 'hover:bg-neutral-50'}`}
                                    >
                                        <span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full ${cfg.bg}`}>
                                            <Icon className={`h-5 w-5 ${cfg.color}`} aria-hidden="true" />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className={`block font-poppins text-sm leading-snug ${!n.readAt ? 'font-bold text-neutral-900' : 'font-semibold text-neutral-700'}`}>{n.title}</span>
                                            <span className="mt-0.5 block font-poppins text-xs leading-relaxed text-neutral-500">
                                                {n.body}{when ? ` · ${when}` : ''}
                                            </span>
                                            <span className="mt-1.5 block font-poppins text-[11px] text-neutral-400">{timeAgo(n.createdAt)}</span>
                                        </span>
                                        {!n.readAt && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-primary-500" aria-label="Unread" />}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </div>
    );
}
