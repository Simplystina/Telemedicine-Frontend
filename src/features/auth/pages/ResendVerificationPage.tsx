import { Link, useLocation } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import AuthLayout from '../components/AuthLayout';
import AuthHeader from '../components/AuthHeader';
import ResendVerificationForm from '../components/ResendVerificationForm';

function ResendVerificationPage() {
    const location = useLocation();
    const initialEmail = (location.state as { email?: string } | null)?.email ?? '';

    return (
        <AuthLayout>
            <AuthHeader title="Get a new link" subtitle="Enter your email and we'll send you a new verification link." />

            <ResendVerificationForm initialEmail={initialEmail} />

            <div className="text-center">
                <Link
                    to="/auth/login"
                    className="inline-flex items-center gap-2 font-poppins text-sm font-semibold text-neutral-600 hover:text-neutral-900 transition-colors"
                >
                    <FiArrowLeft aria-hidden="true" />
                    Back to sign in
                </Link>
            </div>

            <p className="text-center font-poppins text-sm text-neutral-500">
                Questions?{' '}
                <a href="mailto:support@likita24.com" className="font-semibold text-neutral-900 hover:text-primary-600">
                    Contact our support team
                </a>
            </p>
        </AuthLayout>
    );
}

export default ResendVerificationPage;
