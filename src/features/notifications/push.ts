import { notificationsApi } from './api';

export type PushSupport = 'supported' | 'unsupported';

export function isPushSupported(): boolean {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

/** iPhone/iPad only deliver push to the site installed on the home screen. */
function isIOS(): boolean {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function isStandalone(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

/** Whether we can offer the opt-in on this device right now. */
export function canOfferPush(): boolean {
    if (!isPushSupported()) return false;
    if (isIOS() && !isStandalone()) return false;
    return true;
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
    const padding = '='.repeat((4 - (base64.length % 4)) % 4);
    const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
    const out = new Uint8Array(new ArrayBuffer(raw.length));
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
}

/** Subscribe this device (reusing an existing subscription) and register it with the backend. */
async function subscribeAndRegister(): Promise<void> {
    const reg = await navigator.serviceWorker.ready;
    const publicKey = await notificationsApi.publicKey();
    const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));
    await notificationsApi.subscribe(sub.toJSON());
}

export type EnablePushResult = 'enabled' | 'denied' | 'unsupported' | 'unavailable';

/** Must be called from a user gesture (a click), or browsers block the permission request. */
export async function enablePush(): Promise<EnablePushResult> {
    if (!canOfferPush()) return 'unsupported';
    if ((await Notification.requestPermission()) !== 'granted') return 'denied';
    try {
        await subscribeAndRegister();
        return 'enabled';
    } catch {
        return 'unavailable'; // e.g. 503: push isn't configured on the server
    }
}

/** Run on every login: re-registers the device so it belongs to whoever is signed in. */
export async function syncPushSubscription(): Promise<void> {
    if (!isPushSupported() || Notification.permission !== 'granted') return;
    try {
        await subscribeAndRegister();
    } catch {
        /* push not configured or offline: nothing to do */
    }
}

/** On logout: remove the device from the user on the server, then in the browser. */
export async function removePushSubscription(accessToken: string): Promise<void> {
    if (!isPushSupported()) return;
    try {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager.getSubscription();
        if (!sub) return;
        await notificationsApi.unsubscribe(sub.endpoint, accessToken).catch(() => { });
        await sub.unsubscribe();
    } catch {
        /* best effort */
    }
}
