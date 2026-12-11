import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { GOOGLE_CLIENT_ID, loadGoogleScript } from '../google';

/** Maps the backend's Google error messages to friendly copy. */
function friendlyError(error: unknown): string {
    const err = error as { response?: { status?: number; data?: { message?: string } } };
    const status = err?.response?.status;
    const message: string = err?.response?.data?.message || '';
    if (status === 503) return 'Google sign-in is unavailable right now. Please use your email and password.';
    if (message.includes('not verified')) return 'Please use a Google account with a verified email address.';
    if (message.includes('different Google account')) {
        return 'This account is linked to another Google account. Use that one, or sign in with your password.';
    }
    if (message.includes('deactivated')) return 'This account has been deactivated.';
    // Invalid token, admin accounts, missing token: don't reveal more than needed.
    return 'Google sign-in failed. Try again.';
}

/** Official Google button ("Continue with Google"). Hidden when no client ID is configured. */
function GoogleSignInButton() {
    const { googleLogin } = useAuth();
    const containerRef = useRef<HTMLDivElement>(null);
    const handlerRef = useRef(googleLogin);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        handlerRef.current = googleLogin;
    }, [googleLogin]);

    useEffect(() => {
        if (!GOOGLE_CLIENT_ID) return;
        let cancelled = false;

        loadGoogleScript()
            .then((google) => {
                const el = containerRef.current;
                if (cancelled || !el) return;
                google.accounts.id.initialize({
                    client_id: GOOGLE_CLIENT_ID,
                    callback: async ({ credential }) => {
                        try {
                            await handlerRef.current(credential);
                        } catch (error) {
                            toast.error(friendlyError(error));
                        }
                    },
                });
                google.accounts.id.renderButton(el, {
                    theme: 'outline',
                    size: 'large',
                    text: 'continue_with',
                    shape: 'rectangular',
                    logo_alignment: 'center',
                    width: Math.min(400, Math.max(200, Math.round(el.clientWidth))),
                });
            })
            .catch(() => !cancelled && setFailed(true));

        return () => {
            cancelled = true;
        };
    }, []);

    if (!GOOGLE_CLIENT_ID || failed) return null;

    return <div ref={containerRef} className="flex min-h-11 w-full justify-center" />;
}

export default GoogleSignInButton;
