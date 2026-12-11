import { useSyncExternalStore } from "react";

/**
 * One shared place for "can this app be installed right now?".
 * The browser fires `beforeinstallprompt` once, early, so it is captured here at startup
 * (imported from main.tsx) and handed to whichever component asks: the banner and the sidebar menu item.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const INSTALLED_KEY = "likita24-installed";

export function isIOS() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

export function isMobileDevice() {
  const ua = navigator.userAgent;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function rememberInstalled() {
  try {
    localStorage.setItem(INSTALLED_KEY, "1");
  } catch {
    /* ignore */
  }
}

export function isInstalled() {
  if (isStandalone()) {
    rememberInstalled();
    return true;
  }
  try {
    return localStorage.getItem(INSTALLED_KEY) === "1";
  } catch {
    return false;
  }
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    // Stop the browser's own mini-banner; we decide where to offer the install.
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    rememberInstalled();
    deferred = null;
    emit();
  });
}

/** Opens the browser's install dialog. Returns the user's choice, or null if there was nothing to show. */
export async function promptInstall(): Promise<"accepted" | "dismissed" | null> {
  const event = deferred;
  if (!event) return null;
  await event.prompt();
  const { outcome } = await event.userChoice;
  deferred = null; // a prompt event can only be used once
  emit();
  return outcome;
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

/** Snapshot is a string so useSyncExternalStore compares by value: "native" | "ios" | "none". */
function getSnapshot(): "native" | "ios" | "none" {
  if (isInstalled()) return "none";
  if (deferred) return "native";
  if (isIOS()) return "ios";
  return "none";
}

/** native = browser can show its install dialog; ios = needs Share → Add to Home Screen; none = nothing to offer. */
export function useInstallMode() {
  return useSyncExternalStore(subscribe, getSnapshot, () => "none" as const);
}
