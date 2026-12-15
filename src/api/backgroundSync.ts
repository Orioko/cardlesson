import { isWithinServerHours, RETRY_PENDING_MS } from '../../shared/constants/serverSchedule';
import { flushPendingTimerRecords, hasPendingTimerRecords } from '../utils/timerRecords';
import { fetchWords, wordsSync } from '../utils/wordsApi';
import { isOffline, onReconnect } from '../../shared/api/connectivity';
import { getUserId } from './session';
import { flushPendingSettings, hasPendingSettings } from './settingsApi';

// Background sync: everything done offline (words, records, settings)
// reaches the server when the tab becomes visible, when the network comes back, after changes
// and when the connection is restored. The server is not polled: a retry every RETRY_PENDING_MS
// happens only with pending changes and within server hours (see serverSchedule).

let running: Promise<void> | null = null;
const syncedListeners = new Set<() => void>();

// onSynced lets the dictionary reload after background sync.
export const onSynced = (listener: () => void): (() => void) => {
  syncedListeners.add(listener);
  return () => {
    syncedListeners.delete(listener);
  };
};

export const syncNow = (): Promise<void> => {
  if (!running) {
    running = (async () => {
      const userId = getUserId();
      if (!userId) {
        return;
      }
      try {
        await fetchWords();
        if (!isOffline()) {
          await flushPendingTimerRecords();
          await flushPendingSettings(userId);
          syncedListeners.forEach((listener) => listener());
        }
      } catch (error) {
        console.error('Background sync failed:', error);
      }
    })().finally(() => {
      running = null;
    });
  }
  return running;
};

// startBackgroundSync runs once at app start and returns a function that stops it.
export const startBackgroundSync = (): (() => void) => {
  const offReconnect = onReconnect(() => void syncNow());
  const onOnline = () => void syncNow();
  const onVisible = () => {
    if (document.visibilityState === 'visible') {
      void syncNow();
    }
  };
  window.addEventListener('online', onOnline);
  document.addEventListener('visibilitychange', onVisible);
  const retry = window.setInterval(() => {
    const userId = getUserId();
    if (!userId || !isOffline() || !isWithinServerHours()) {
      return;
    }
    void wordsSync()
      .pendingCount()
      .then((words) => {
        if (words > 0 || hasPendingTimerRecords() || hasPendingSettings(userId)) {
          void syncNow();
        }
      });
  }, RETRY_PENDING_MS);

  return () => {
    offReconnect();
    window.removeEventListener('online', onOnline);
    document.removeEventListener('visibilitychange', onVisible);
    window.clearInterval(retry);
  };
};
