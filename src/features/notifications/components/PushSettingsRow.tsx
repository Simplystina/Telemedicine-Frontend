import { FiBell, FiBellOff } from 'react-icons/fi';
import { usePushStatus } from '../usePushStatus';

const HINT = {
    unsupported: "This browser can't show push notifications.",
    'needs-install': 'On iPhone and iPad, add Likita24 to your Home Screen first (Share → Add to Home Screen), then open it from there to turn this on.',
    unavailable: 'Push notifications are not available right now. Please try again later.',
    blocked: 'Notifications are blocked for this site. Allow them in your browser or phone settings, then come back.',
} as const;

/** Always-visible switch for push notifications on this device, shown on the Notifications page. */
export default function PushSettingsRow() {
    const { state, busy, enable, disable } = usePushStatus();
    if (state === 'loading') return null;

    const on = state === 'on';
    const hint = state in HINT ? HINT[state as keyof typeof HINT] : null;

    return (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${on ? 'bg-green-50 text-green-600' : 'bg-primary-50 text-primary-600'}`}>
                {on ? <FiBell className="h-5 w-5" aria-hidden="true" /> : <FiBellOff className="h-5 w-5" aria-hidden="true" />}
            </span>
            <div className="min-w-0 flex-1 basis-56">
                <p className="font-poppins text-sm font-semibold text-neutral-900">
                    Push notifications {on ? 'are on' : 'are off'} on this device
                </p>
                <p className="font-poppins text-xs text-neutral-600">
                    {hint ?? (on
                        ? 'You will get alerts for new messages and appointment updates, even when Likita24 is closed.'
                        : 'Get alerts for new messages and appointment updates, even when Likita24 is closed.')}
                </p>
            </div>
            {(state === 'off' || state === 'on') && (
                <button
                    type="button"
                    onClick={on ? disable : enable}
                    disabled={busy}
                    className={`h-10 shrink-0 rounded-xl px-4 font-poppins text-sm font-semibold transition-colors disabled:opacity-60 ${on
                        ? 'border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                        : 'bg-primary-600 text-white hover:bg-primary-700'}`}
                >
                    {busy ? 'Please wait…' : on ? 'Turn off' : 'Turn on'}
                </button>
            )}
        </div>
    );
}
