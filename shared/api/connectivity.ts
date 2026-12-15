// The offline banner appears when the connection drops, hides after BANNER_AUTO_HIDE_MS or on close,
// and shows again only after the connection comes back and drops again.
//
// No React here: shared/ resolves packages from the root node_modules, while the mobile app
// must use its own React. Each app wraps subscribeConnectivity in a hook.
const BANNER_AUTO_HIDE_MS = 6000;

let offline = false;
let bannerVisible = false;
let hideTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();
const reconnectListeners = new Set<() => void>();

const subscribeTo = (set: Set<() => void>, listener: () => void): (() => void) => {
  set.add(listener);
  return () => {
    set.delete(listener);
  };
};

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

export const subscribeConnectivity = (listener: () => void): (() => void) =>
  subscribeTo(listeners, listener);

export const onReconnect = (listener: () => void): (() => void) =>
  subscribeTo(reconnectListeners, listener);

export const setOffline = (value: boolean): void => {
  if (offline === value) {
    return;
  }
  offline = value;
  if (value) {
    bannerVisible = true;
    hideTimer = setTimeout(hideBanner, BANNER_AUTO_HIDE_MS);
  } else {
    reconnectListeners.forEach((listener) => listener());
    hideBanner();
  }
  notify();
};

export const isOffline = (): boolean => offline;

export const isOfflineBannerVisible = (): boolean => bannerVisible;

export const dismissOfflineBanner = (): void => hideBanner();
