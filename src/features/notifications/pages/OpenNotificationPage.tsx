import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/store/useAuthStore';

/** Landing route for push-notification taps: sends the user to the right screen for their role. */
export default function OpenNotificationPage() {
    const role = useAuthStore((s) => s.user?.role);
    const [params] = useSearchParams();
    const base = role === 'doctor' ? '/doctor' : '/patient';
    const screen = params.get('type') === 'new_message' ? 'messages' : 'appointments';
    return <Navigate to={`${base}/${screen}`} replace />;
}
