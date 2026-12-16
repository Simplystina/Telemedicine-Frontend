import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/store/useAuthStore';

type EmailLinkTarget = 'appointment' | 'doctor' | 'doctors' | 'notification-settings';

/**
 * Landing routes for links in emails (/appointments/:id, /doctors, /doctors/:id, /settings/notifications).
 * They are role-less URLs, so this sends the signed-in user to the matching screen for their role.
 */
export default function EmailLinkPage({ target }: { target: EmailLinkTarget }) {
    const role = useAuthStore((s) => s.user?.role);
    const base = role === 'doctor' ? '/doctor' : '/patient';

    switch (target) {
        case 'appointment':
            return <Navigate to={`${base}/appointments`} replace />;
        case 'notification-settings':
            return <Navigate to={`${base}/notifications`} replace />;
        case 'doctor':
        case 'doctors':
            // Doctors have no booking page; patients browse (and book) from the doctor list.
            return <Navigate to={role === 'doctor' ? '/doctor' : '/patient/browse-doctors'} replace />;
    }
}
