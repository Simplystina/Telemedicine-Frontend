import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiArrowRight } from 'react-icons/fi';
import { authApi } from '../api/authApi';
import AuthLayout from '../components/AuthLayout';
import AuthHeader from '../components/AuthHeader';
import ResendVerificationForm from '../components/ResendVerificationForm';
import { AuthStatusIcon } from '../components/AuthStatus';
import { authPrimaryButton, authSecondaryButton } from '../components/authStyles';

type Outcome =
    | { kind: 'loading' }
    | { kind: 'success' }
    | { kind: 'already' }
    | { kind: 'broken' } // no token in the link
    | { kind: 'invalid' } // invalid or expired token
    | { kind: 'error' }; // network, rate limit, anything unexpected

function outcomeFromError(error: unknown): Outcome {
    const err = error as { response?: { status?: number; data?: { message?: string | string[] } } };
    const raw = err?.response?.data?.message;
    const message = (Array.isArray(raw) ? raw.join(' ') : raw ?? '').toLowerCase();
    if (err?.response?.status === 400) {
        if (message.includes('token is required')) return { kind: 'broken' };
        if (message.includes('invalid') || message.includes('expired')) return { kind: 'invalid' };
    }
    return { kind: 'error' };
}

function VerifyEmailPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');
    const [outcome, setOutcome] = useState<Outcome>(token ? { kind: 'loading' } : { kind: 'broken' });
    // The link is single-purpose: call the API exactly once per page load, never retry.
    const called = useRef(false);

    useEffect(() => {
        if (!token || called.current) return;
        called.current = true;
        authApi
            .verifyEmail(token)
            .then((res) => {
                const already = (res?.message ?? '').toLowerCase().includes('already verified');
                setOutcome({ kind: already ? 'already' : 'success' });
            })
            .catch((error: unknown) => setOutcome(outcomeFromError(error)));
    }, [token]);

    return (
        <AuthLayout>
            {outcome.kind === 'loading' && (
                <div role="status" className="space-y-6">
                    <AuthStatusIcon tone="loading" />
                    <AuthHeader title="Verifying your email" subtitle="Please wait while we confirm your email address..." />
                </div>
            )}

            {(outcome.kind === 'success' || outcome.kind === 'already') && (
                <div className="space-y-6">
                    <AuthStatusIcon tone="success" />
                    <AuthHeader
                        title={outcome.kind === 'already' ? "You're already verified" : 'Email verified'}
                        subtitle={
                            outcome.kind === 'already'
                                ? 'Your email address was verified before. You can log in to your account.'
                                : 'Your email has been verified. You now have full access to your account.'
                        }
                    />
                    <Link to="/auth/login" className={authPrimaryButton}>
                        Log in
                        <FiArrowRight aria-hidden="true" />
                    </Link>
                </div>
            )}

            {outcome.kind === 'broken' && (
                <div className="space-y-6">
                    <AuthStatusIcon tone="warning" />
                    <AuthHeader
                        title="This link is incomplete"
                        subtitle="The verification link is broken. Enter your email and we'll send you a new one."
                    />
                    <ResendVerificationForm />
                    <Link to="/auth/login" className={authSecondaryButton}>
                        Log in
                    </Link>
                </div>
            )}

            {outcome.kind === 'invalid' && (
                <div className="space-y-6">
                    <AuthStatusIcon tone="error" />
                    <AuthHeader
                        title="Link invalid or expired"
                        subtitle="This link is invalid or has expired. If you've already verified, log in. Otherwise request a new link."
                    />
                    <div className="space-y-3">
                        <Link to="/auth/login" className={authPrimaryButton}>
                            Log in
                        </Link>
                        <Link to="/auth/resend-verification" className={authSecondaryButton}>
                            Request a new link
                        </Link>
                    </div>
                </div>
            )}

            {outcome.kind === 'error' && (
                <div className="space-y-6">
                    <AuthStatusIcon tone="error" />
                    <AuthHeader
                        title="Could not verify"
                        subtitle="Something went wrong while checking your link. Please try again in a moment, or request a new link."
                    />
                    <div className="space-y-3">
                        <Link to="/auth/resend-verification" className={authPrimaryButton}>
                            Request a new link
                        </Link>
                        <Link to="/auth/login" className={authSecondaryButton}>
                            Log in
                        </Link>
                    </div>
                </div>
            )}

            <p className="text-center font-poppins text-sm text-neutral-500">
                Questions?{' '}
                <a href="mailto:support@likita24.com" className="font-semibold text-neutral-900 hover:text-primary-600">
                    Contact our support team
                </a>
            </p>
        </AuthLayout>
    );
}

export default VerifyEmailPage;
