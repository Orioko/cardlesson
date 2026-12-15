import { AppState } from 'react-native';
import { isWithinServerHours, RETRY_PENDING_MS } from '../../../../shared/constants/serverSchedule';
import { fetchWords, wordsSync } from '../../api/wordsApi';
import { isOffline, onReconnect } from '../../../../shared/api/connectivity';
import { getCurrentUser } from '../api/session';
import { flushPendingSettings, hasPendingSettings } from '../storage/languageSettings';
import { flushPendingTimerRecords, hasPendingTimerRecords } from '../storage/timerRecords';

// Background sync: everything done offline (words, records, settings)
// reaches the server on launch, when the app returns to the foreground, after changes
// and when the connection comes back. The server is not polled: a retry every RETRY_PENDING_MS
// happens only with pending changes and within server hours (see serverSchedule).

let running: Promise<void> | null = null;
const syncedListeners = new Set<() => void>();

// onSynced lets the dictionary screen reload after background sync.
export const onSynced = (listener: () => void): (() => void) => {
  syncedListeners.add(listener);
  return () => {
    syncedListeners.delete(listener);
  };
};

export const syncNow = (): Promise<void> => {
  if (!running) {
    running = (async () => {
      if (!(await getCurrentUser())) {
        return;
      }
      try {
        await fetchWords();
        if (!isOffline()) {
          await flushPendingTimerRecords();
          await flushPendingSettings();
          syncedListeners.forEach((listener) => listener());
        }
      } catch (error) {
        console.warn('Background sync failed:', error);
      }
    })().finally(() => {
      running = null;
    });
  }
  return running;
};

const hasPendingChanges = async (): Promise<boolean> => {
  if (!(await getCurrentUser())) {
    return false;
  }
  return (
    (await (await wordsSync()).pendingCount()) > 0 ||
    (await hasPendingTimerRecords()) ||
    (await hasPendingSettings())
  );
};

// startBackgroundSync runs once after sign-in and returns a function that stops it.
export const startBackgroundSync = (): (() => void) => {
  void syncNow();

  const offReconnect = onReconnect(() => void syncNow());
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      void syncNow();
    }
  });
  const retry = setInterval(() => {
    if (isOffline() && isWithinServerHours()) {
      void hasPendingChanges().then((pending) => {
        if (pending) {
          void syncNow();
        }
      });
    }
  }, RETRY_PENDING_MS);

  return () => {
    offReconnect();
    appState.remove();
    clearInterval(retry);
  };
};
