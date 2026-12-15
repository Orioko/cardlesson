import { useSyncExternalStore } from 'react';

// Server reachability: client.ts reports every successful and failed request,
// and data comes from the saved copy while offline.
//
// The offline banner should not get in the way: it appears when the connection drops,
// hides after BANNER_AUTO_HIDE_MS or on close, and shows again
// only after the connection comes back and drops again, not on every screen.
const BANNER_AUTO_HIDE_MS = 6000;

let offline = false;
let bannerVisible = false;
let hideTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

const notify = (): void => listeners.forEach((listener) => listener());

const hideBanner = (): void => {
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
  if (bannerVisible) {
    bannerVisible = false;
    notify();
  }
};

const reconnectListeners = new Set<() => void>();

// onReconnect subscribes to the connection coming back (used by background sync).
export const onReconnect = (listener: () => void): (() => void) => {
  reconnectListeners.add(listener);
  return () => {
    reconnectListeners.delete(listener);
  };
};

export const setOffline = (value: boolean): void => {
  if (offline === value) {
    return;
  }
  offline = value;
  if (!value) {
    reconnectListeners.forEach((listener) => listener());
  }
  if (value) {
    bannerVisible = true;
    hideTimer = setTimeout(hideBanner, BANNER_AUTO_HIDE_MS);
    notify();
  } else {
    hideBanner();
    notify();
  }
};

export const isOffline = (): boolean => offline;

export const dismissOfflineBanner = (): void => hideBanner();

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getBannerVisible = (): boolean => bannerVisible;

export const useIsOffline = (): boolean => useSyncExternalStore(subscribe, isOffline);

export const useOfflineBanner = (): boolean => useSyncExternalStore(subscribe, getBannerVisible);
