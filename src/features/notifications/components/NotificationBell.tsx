import { Link } from 'react-router-dom';
import { FiBell } from 'react-icons/fi';
import { useUnreadCount } from '../hooks';

/** Bell with an unread badge, linking to the role's notifications page. */
export default function NotificationBell({ to }: { to: string }) {
    const { data: count = 0 } = useUnreadCount();
    return (
        <Link
            to={to}
            aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
            className="relative grid h-10 w-10 place-items-center rounded-full text-neutral-600 hover:bg-neutral-100"
        >
            <FiBell className="w-5 h-5" aria-hidden="true" />
            {count > 0 && (
                <span className="absolute right-0.5 top-0.5 min-w-4.5 rounded-full border-2 border-white bg-red-500 px-1 text-center font-poppins text-[10px] font-bold leading-4 text-white">
                    {count > 99 ? '99+' : count}
                </span>
            )}
        </Link>
    );
}
