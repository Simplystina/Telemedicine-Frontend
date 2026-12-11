import axios from "axios";
import { toast } from "react-hot-toast";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { ADMIN_LOGIN_PATH } from "@/features/admin/config";

const BASE_URL = import.meta.env.VITE_API_URL as string;

export const api = axios.create({ baseURL: BASE_URL });

// Attach token to every request
api.interceptors.request.use((config) => {
    const token = useAuthStore.getState().user?.token;
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Queue of requests waiting on a token refresh
let isRefreshing = false;
let waitQueue: { resolve: (token: string) => void; reject: (err: unknown) => void }[] = [];

function drainQueue(error: unknown, token: string | null) {
    waitQueue.forEach(p => (error ? p.reject(error) : p.resolve(token!)));
    waitQueue = [];
}

/** Refresh session is gone (reset, logout elsewhere, suspension): sign out locally and go to the right login page. */
function forceSignOut() {
    const wasAdmin = useAuthStore.getState().user?.role === "admin";
    useAuthStore.getState().logout();
    window.location.assign(wasAdmin ? ADMIN_LOGIN_PATH : "/auth/login");
}

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const original = error.config;
        const body = error.response?.data;

        // Doctor approval status changed while the app was open: update the banner, no generic error toast.
        if (error.response?.status === 403 && typeof body?.code === "string" && body.code.startsWith("DOCTOR_")) {
            window.dispatchEvent(new CustomEvent("doctor-status", { detail: body.doctorStatus }));
            error.handled = true;
            return Promise.reject(error);
        }

        // Rate limited: tell the user once, never auto-retry.
        if (error.response?.status === 429) {
            toast.error("Too many attempts, try again in a minute.", { id: "rate-limit" });
            error.handled = true;
            return Promise.reject(error);
        }

        // Only attempt refresh if we actually have a token (i.e. user was logged in)
        const hasToken = !!useAuthStore.getState().user?.token;
        if (error.response?.status !== 401 || original._retry || !hasToken) {
            return Promise.reject(error);
        }

        // If already refreshing, queue this request until refresh completes
        if (isRefreshing) {
            return new Promise<string>((resolve, reject) => {
                waitQueue.push({ resolve, reject });
            }).then((token) => {
                original.headers.Authorization = `Bearer ${token}`;
                return api(original);
            });
        }

        original._retry = true;
        isRefreshing = true;

        try {
            const storedRefreshToken = useAuthStore.getState().refreshToken;

            // No refresh token stored — can't refresh, surface the 401
            if (!storedRefreshToken) {
                drainQueue(error, null);
                isRefreshing = false;
                return Promise.reject(error);
            }
            // Use raw axios so this call isn't caught by this interceptor
            const { data } = await axios.post<{ accessToken: string; refreshToken?: string }>(
                `${BASE_URL}/auth/refresh`,
                { refreshToken: storedRefreshToken }
            );

            const newToken = data.accessToken;
            if (data.refreshToken) {
                useAuthStore.getState().setRefreshToken(data.refreshToken);
            }
            const currentUser = useAuthStore.getState().user;
            if (currentUser) {
                useAuthStore.getState().setUser({ ...currentUser, token: newToken });
            }

            drainQueue(null, newToken);
            original.headers.Authorization = `Bearer ${newToken}`;
            return api(original);
        } catch (refreshError) {
            drainQueue(refreshError, null);
            // A 401 from refresh means the session is over everywhere: sign out.
            if (axios.isAxiosError(refreshError) && refreshError.response?.status === 401) forceSignOut();
            return Promise.reject(error);
        } finally {
            isRefreshing = false;
        }
    }
);
