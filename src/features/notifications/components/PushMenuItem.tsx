import { FiBell } from 'react-icons/fi';
import { usePushStatus } from '../usePushStatus';

/** Sidebar entry: only appears while notifications can still be turned on, hidden once they are on. */
export default function PushMenuItem() {
    const { state, busy, enable } = usePushStatus();
    if (state !== 'off') return null;

    return (
        <button
            type="button"
            onClick={enable}
            disabled={busy}
            className="w-full flex items-center px-3 py-2.5 rounded-lg font-poppins text-xs md:text-sm font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 transition-colors disabled:opacity-60"
        >
            <FiBell className="w-5 h-5 mr-3 shrink-0" />
            {busy ? 'Turning on…' : 'Turn on notifications'}
        </button>
    );
}
