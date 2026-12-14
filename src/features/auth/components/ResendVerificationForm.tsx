import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiMail } from 'react-icons/fi';
import AuthButton from './AuthButton';
import FormInput from './FormInput';
import { AuthAlert } from './AuthStatus';
import { useResendVerification } from '../hooks/useResendVerification';

/** Email field + "Send verification link" button with the 60-second cooldown. */
export default function ResendVerificationForm({ initialEmail = '' }: { initialEmail?: string }) {
    const [email, setEmail] = useState(initialEmail);
    const { send, isSending, cooldown, result } = useResendVerification();

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        void send(email);
    };

    return (
        <form onSubmit={onSubmit} className="space-y-4">
            <FormInput
                label="Email"
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. john@example.com"
                icon={<FiMail className="h-5 w-5" />}
                required
            />

            {result?.kind === 'error' && <AuthAlert>{result.message}</AuthAlert>}
            {result && result.kind !== 'error' && (
                <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-3.5 font-poppins text-sm font-medium text-green-800">
                    {result.message}
                    {result.kind === 'already' && (
                        <>
                            {' '}
                            <Link to="/auth/login" className="font-semibold underline">Log in</Link>
                        </>
                    )}
                </div>
            )}

            <AuthButton isLoading={isSending} loadingText="Sending link..." disabled={cooldown > 0}>
                {cooldown > 0 ? `Send again in ${cooldown}s` : 'Send verification link'}
            </AuthButton>
        </form>
    );
}
