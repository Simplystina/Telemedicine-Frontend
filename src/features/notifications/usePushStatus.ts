import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { notificationsApi } from './api';
import { canOfferPush, enablePush, isPushSupported, isStandalone, removePushSubscription } from './push';

/**
 * unsupported: this browser can't do push
 * needs-install: iPhone/iPad, only works once added to the home screen
 * unavailable: server has push switched off
 * blocked: the user denied permission in the browser
 * off: can be turned on / on: this device is subscribed
 */
export type PushState = 'loading' | 'unsupported' | 'needs-install' | 'unavailable' | 'blocked' | 'off' | 'on';

const isIOSDevice = () =>
    /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

async function hasSubscription(): Promise<boolean> {
    try {
        const reg = await navigator.serviceWorker.getRegistration();
        return !!(await reg?.pushManager.getSubscription());
    } catch {
        return false;
    }
}

export function usePushStatus() {
    const token = useAuthStore((s) => s.user?.token);
    const supported = isPushSupported();
    const [subscribed, setSubscribed] = useState<boolean | null>(null);
    const [permission, setPermission] = useState<NotificationPermission>(supported ? Notification.permission : 'default');
    const [busy, setBusy] = useState(false);

    const { isError: serverOff, isSuccess: serverOn } = useQuery({
        queryKey: ['notifications', 'push-key'],
        queryFn: notificationsApi.publicKey,
        enabled: !!token && supported,
        retry: false,
        staleTime: Infinity,
    });

    const refresh = useCallback(async () => {
        if (!supported) return;
        setPermission(Notification.permission);
        setSubscribed(await hasSubscription());
    }, [supported]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void refresh();
    }, [refresh]);

    let state: PushState;
    if (!supported) state = isIOSDevice() && !isStandalone() ? 'needs-install' : 'unsupported';
    else if (isIOSDevice() && !isStandalone()) state = 'needs-install';
    else if (serverOff) state = 'unavailable';
    else if (!serverOn || subscribed === null) state = 'loading';
    else if (permission === 'denied') state = 'blocked';
    else if (permission === 'granted' && subscribed) state = 'on';
    else state = 'off';

    const enable = async () => {
        if (!canOfferPush()) return;
        setBusy(true);
        const result = await enablePush();
        await refresh();
        setBusy(false);
        if (result === 'enabled') toast.success('Notifications turned on.');
        else if (result === 'denied') toast.error('Notifications are blocked. Allow them in your browser settings.');
        else toast.error('Notifications are not available right now.');
    };

    const disable = async () => {
        if (!token) return;
        setBusy(true);
        await removePushSubscription(token);
        await refresh();
        setBusy(false);
        toast.success('Notifications turned off on this device.');
    };

    return { state, busy, enable, disable };
}
