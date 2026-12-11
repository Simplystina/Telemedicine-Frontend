import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { useSocket } from '@/features/messages/context/SocketContext';
import { notificationsApi } from './api';
import type { AppNotification } from './types';

const LIST_KEY = ['notifications', 'list'] as const;
const COUNT_KEY = ['notifications', 'unread-count'] as const;

/** Notifications exist for patients and doctors only. */
function useNotificationsEnabled() {
    const user = useAuthStore((s) => s.user);
    return !!user?.token && (user.role === 'patient' || user.role === 'doctor');
}

export function useNotifications() {
    const enabled = useNotificationsEnabled();
    return useQuery({ queryKey: LIST_KEY, queryFn: () => notificationsApi.list(50), enabled });
}

export function useUnreadCount() {
    const enabled = useNotificationsEnabled();
    return useQuery({
        queryKey: COUNT_KEY,
        queryFn: notificationsApi.unreadCount,
        enabled,
        refetchOnWindowFocus: true,
    });
}

export function useMarkRead() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => notificationsApi.markRead(id),
        onSuccess: (updated) => {
            qc.setQueryData<AppNotification[]>(LIST_KEY, (list) =>
                list?.map((n) => (n.id === updated.id ? updated : n))
            );
            qc.invalidateQueries({ queryKey: COUNT_KEY });
        },
    });
}

export function useMarkAllRead() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: notificationsApi.markAllRead,
        onSuccess: () => {
            const now = new Date().toISOString();
            qc.setQueryData<AppNotification[]>(LIST_KEY, (list) =>
                list?.map((n) => (n.readAt ? n : { ...n, readAt: now }))
            );
            qc.setQueryData(COUNT_KEY, 0);
        },
    });
}

/** Mount once: new notifications arrive on the socket and update the list and the badge live. */
export function useLiveNotifications() {
    const enabled = useNotificationsEnabled();
    const qc = useQueryClient();
    const { onNotification } = useSocket();

    useEffect(() => {
        if (!enabled) return;
        return onNotification((n) => {
            const list = qc.getQueryData<AppNotification[]>(LIST_KEY);
            if (!list) {
                // List not loaded yet: the first fetch will include it; just refresh the badge.
                qc.invalidateQueries({ queryKey: COUNT_KEY });
            } else if (!list.some((x) => x.id === n.id)) {
                qc.setQueryData<AppNotification[]>(LIST_KEY, [n, ...list]);
                qc.setQueryData<number>(COUNT_KEY, (c) => (c ?? 0) + 1);
            }
            // Approval status changed: refresh the doctor's profile so the banner and locked pages update.
            if (n.type.startsWith('doctor_')) qc.invalidateQueries({ queryKey: ['my-doctor-profile'] });
            toast(n.title, { icon: '🔔' });
        });
    }, [enabled, onNotification, qc]);
}
