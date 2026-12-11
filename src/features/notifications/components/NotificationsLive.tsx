import { useLiveNotifications } from '../hooks';

/** Renders nothing; keeps the notification list and badge in sync with the socket. */
export default function NotificationsLive() {
    useLiveNotifications();
    return null;
}
