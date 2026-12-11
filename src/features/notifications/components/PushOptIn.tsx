import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FiBell, FiX } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { notificationsApi } from '../api';
import { canOfferPush, enablePush, isPushSupported, syncPushSubscription } from '../push';

const DISMISS_KEY = 'push-optin-dismissed-at';
const DISMISS_DAYS = 14;

function recentlyDismissed() {
    try {
        const at = Number(localStorage.getItem(DISMISS_KEY));
        return !!at && Date.now() - at < DISMISS_DAYS * 86_400_000;
    } catch {
        return false;
    }
}

/**
 * Shown inside the patient and doctor dashboards (after login, never on page load).
 * Also re-registers this device with the backend on every login when permission was already granted.
 */
export default function PushOptIn() {
    const token = useAuthStore((s) => s.user?.token);
    const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(
        isPushSupported() ? Notification.permission : 'unsupported'
    );
    const [dismissed, setDismissed] = useState(recentlyDismissed);
    const [busy, setBusy] = useState(false);

    // Hide the opt-in entirely when the server has push switched off (503).
    const { isError: pushUnavailable, isSuccess: pushAvailable } = useQuery({
        queryKey: ['notifications', 'push-key'],
        queryFn: notificationsApi.publicKey,
        enabled: !!token && isPushSupported(),
        retry: false,
        staleTime: Infinity,
    });

    // Every login: move this device to whoever is signed in.
    useEffect(() => {
        if (token && pushAvailable) void syncPushSubscription();
    }, [token, pushAvailable]);

    if (!token || permission !== 'default' || dismissed || pushUnavailable || !pushAvailable || !canOfferPush()) {
        return null;
    }

    const dismiss = () => {
        setDismissed(true);
        try {
            localStorage.setItem(DISMISS_KEY, String(Date.now()));
        } catch { /* ignore */ }
    };

    const onEnable = async () => {
        setBusy(true);
        const result = await enablePush();
        setBusy(false);
        setPermission(isPushSupported() ? Notification.permission : 'unsupported');
        if (result === 'enabled') toast.success('Notifications turned on.');
        else if (result === 'denied') toast.error('Notifications are blocked. You can allow them in your browser settings.');
        else toast.error('Notifications are not available right now.');
    };

    return (
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-primary-100 bg-primary-50 p-3 sm:p-4" role="region" aria-label="Turn on notifications">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-500 text-white">
                <FiBell className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
                <p className="font-poppins text-sm font-semibold text-neutral-900">Turn on notifications</p>
                <p className="font-poppins text-xs text-neutral-600">Get alerts for new messages and appointment updates, even when Likita24 is closed.</p>
            </div>
            <button
                type="button"
                onClick={onEnable}
                disabled={busy}
                className="h-10 shrink-0 rounded-xl bg-primary-600 px-4 font-poppins text-sm font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-60"
            >
                {busy ? 'Enabling…' : 'Turn on'}
            </button>
            <button
                type="button"
                onClick={dismiss}
                aria-label="Not now"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-neutral-500 hover:bg-primary-100"
            >
                <FiX className="h-5 w-5" aria-hidden="true" />
            </button>
        </div>
    );
}
