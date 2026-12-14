import { useCallback, useEffect, useRef, useState } from 'react';
import { authApi } from '../api/authApi';

export const RESEND_COOLDOWN_SECONDS = 60;

export type ResendResult =
    | { kind: 'sent'; message: string }
    | { kind: 'already'; message: string }
    | { kind: 'error'; message: string };

const SENT_MESSAGE = 'If an account exists, a link has been sent. Check your inbox and spam.';
const ALREADY_MESSAGE = 'Your email is already verified. You can log in.';

/**
 * Sends the verification email with the backend's rules in mind:
 * the reply is the same for any address (never say whether an account exists),
 * "already verified" comes back as a normal reply, and the limit is 3 per minute (429),
 * so the button is disabled for 60 seconds after every click.
 */
export function useResendVerification() {
    const [isSending, setIsSending] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [result, setResult] = useState<ResendResult | null>(null);
    const timer = useRef<number | undefined>(undefined);

    useEffect(() => () => window.clearInterval(timer.current), []);

    const startCooldown = useCallback(() => {
        window.clearInterval(timer.current);
        setCooldown(RESEND_COOLDOWN_SECONDS);
        timer.current = window.setInterval(() => {
            setCooldown((s) => {
                if (s <= 1) {
                    window.clearInterval(timer.current);
                    return 0;
                }
                return s - 1;
            });
        }, 1000);
    }, []);

    const send = useCallback(async (email: string) => {
        if (isSending || cooldown > 0) return;
        setIsSending(true);
        setResult(null);
        try {
            const res = await authApi.resendVerification(email.trim());
            const already = (res?.message ?? '').toLowerCase().includes('already verified');
            setResult(already ? { kind: 'already', message: ALREADY_MESSAGE } : { kind: 'sent', message: SENT_MESSAGE });
            startCooldown();
        } catch (error: unknown) {
            const status = (error as { response?: { status?: number } })?.response?.status;
            if (status === 429) {
                setResult({ kind: 'error', message: 'Too many requests. Please wait a minute and try again.' });
                startCooldown();
            } else {
                setResult({ kind: 'error', message: 'Could not send the email. Check your connection and try again.' });
            }
        } finally {
            setIsSending(false);
        }
    }, [isSending, cooldown, startCooldown]);

    return { send, isSending, cooldown, result };
}
