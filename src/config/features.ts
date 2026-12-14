/**
 * Subscriptions are built but hidden while the app is free.
 * Flip to true (or set VITE_SUBSCRIPTIONS_ENABLED=true) to show the Subscription page,
 * its sidebar link, the dashboard banner and the "Subscribe" buttons again.
 */
export const SUBSCRIPTIONS_ENABLED = import.meta.env.VITE_SUBSCRIPTIONS_ENABLED === 'true';
