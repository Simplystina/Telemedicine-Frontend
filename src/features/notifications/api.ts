import axios from 'axios';
import { api } from '@/services/axios';
import type { AppNotification } from './types';

export const notificationsApi = {
    list: async (limit = 50): Promise<AppNotification[]> => {
        const { data } = await api.get<AppNotification[]>('/notifications', { params: { limit } });
        return data;
    },
    unreadCount: async (): Promise<number> => {
        const { data } = await api.get<{ count: number }>('/notifications/unread-count');
        return data.count;
    },
    markRead: async (id: number): Promise<AppNotification> => {
        const { data } = await api.patch<AppNotification>(`/notifications/${id}/read`);
        return data;
    },
    markAllRead: async (): Promise<void> => {
        await api.post('/notifications/read-all');
    },

    // Push
    publicKey: async (): Promise<string> => {
        const { data } = await api.get<{ publicKey: string }>('/notifications/push/public-key');
        return data.publicKey;
    },
    subscribe: async (subscription: PushSubscriptionJSON): Promise<void> => {
        await api.post('/notifications/push/subscribe', subscription);
    },
    /** Raw axios + explicit token so it still works while we are signing out. */
    unsubscribe: async (endpoint: string, accessToken: string): Promise<void> => {
        await axios.post(
            `${import.meta.env.VITE_API_URL}/notifications/push/unsubscribe`,
            { endpoint },
            { headers: { Authorization: `Bearer ${accessToken}` } }
        );
    },
};
