/** Google Identity Services helpers (script loaded on demand, no extra dependency). */

export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) || '';

interface GoogleId {
    initialize: (config: { client_id: string; callback: (response: { credential: string }) => void }) => void;
    renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
    disableAutoSelect: () => void;
}

declare global {
    interface Window {
        google?: { accounts: { id: GoogleId } };
    }
}

let scriptPromise: Promise<NonNullable<Window['google']>> | null = null;

export function loadGoogleScript() {
    if (window.google) return Promise.resolve(window.google);
    scriptPromise ??= new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => (window.google ? resolve(window.google) : reject(new Error('Google script unavailable')));
        script.onerror = () => {
            scriptPromise = null;
            reject(new Error('Could not load Google sign-in'));
        };
        document.head.appendChild(script);
    });
    return scriptPromise;
}

/** Stops Google from silently signing the user straight back in after logout. */
export function disableGoogleAutoSelect() {
    try {
        window.google?.accounts.id.disableAutoSelect();
    } catch {
        /* ignore */
    }
}
