/// <reference lib="webworker" />
// Likita24 service worker: app-shell caching (same rules as before) + Web Push.
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

declare const self: ServiceWorkerGlobalScope;

// ── Caching ─────────────────────────────────────────────────────────────────
// Only the app shell is cached. API calls, sockets and video traffic always hit the network.
self.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

registerRoute(
    new NavigationRoute(createHandlerBoundToURL('/index.html'), {
        denylist: [/^\/api/, /^\/socket\.io/],
    })
);

registerRoute(
    ({ url }) => url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
    new CacheFirst({
        cacheName: 'google-fonts',
        plugins: [
            new ExpirationPlugin({ maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 }),
            new CacheableResponsePlugin({ statuses: [0, 200] }),
        ],
    })
);

// ── Push ────────────────────────────────────────────────────────────────────
interface PushPayload {
    title: string;
    body?: string;
    tag?: string;
    data?: { type?: string; [key: string]: unknown };
}

self.addEventListener('push', (event) => {
    let payload: PushPayload | undefined;
    try {
        payload = event.data?.json();
    } catch {
        return;
    }
    if (!payload?.title) return;
    const p = payload;

    event.waitUntil(
        (async () => {
            // The user is already looking at the app: skip the system banner (the in-app badge updates live).
            const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
            if (wins.some((w) => w.focused)) return;

            await self.registration.showNotification(p.title, {
                body: p.body,
                tag: p.tag, // same tag replaces the earlier one (one per chat)
                icon: '/pwa-192x192.png',
                badge: '/favicon-64x64.png',
                data: p.data,
                // `renotify` is valid at runtime but missing from some TS lib versions
                ...({ renotify: !!p.tag } as object),
            });
        })()
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const type = (event.notification.data as { type?: string } | undefined)?.type ?? '';
    // The app resolves the right screen from the user's role (patient or doctor).
    const url = `/open-notification?type=${encodeURIComponent(type)}`;

    event.waitUntil(
        (async () => {
            const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
            const open = wins[0];
            if (open) {
                await open.focus();
                await open.navigate(url);
                return;
            }
            await self.clients.openWindow(url);
        })()
    );
});
