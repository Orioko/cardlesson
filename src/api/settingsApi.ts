import type { Lang } from '../components/WordCard/types';
import { ApiError } from '../../shared/api/client';
import { apiRequest } from './client';

export interface ServerSettings {
  appLanguage: Lang;
  frontCardLanguage: Lang | null;
  selectedLanguages: Lang[];
  // offer a weekly download of a backup of the words (web only)
  backupReminder?: boolean;
  // false means the user has not saved settings yet and the values are defaults
  saved?: boolean;
}

export const fetchSettings = (): Promise<ServerSettings> => apiRequest('GET', '/api/settings');

export const saveSettingsToServer = (
  settings: Omit<ServerSettings, 'saved'>
): Promise<ServerSettings> => apiRequest('PUT', '/api/settings', settings);

// Settings saved offline stay in the browser and are sent once the server is reachable.
const pendingKey = (userId: string): string => `settings_pending_${userId}`;

// saveSettings saves on the server, or defers until the server is reachable.
export const saveSettings = async (
  userId: string,
  settings: Omit<ServerSettings, 'saved'>
): Promise<void> => {
  try {
    await saveSettingsToServer(settings);
    localStorage.removeItem(pendingKey(userId));
  } catch (error) {
    if (error instanceof ApiError && error.status === 0) {
      localStorage.setItem(pendingKey(userId), JSON.stringify(settings));
      return;
    }
    throw error;
  }
};

// flushPendingSettings sends settings saved offline. true means nothing is pending.
export const flushPendingSettings = async (userId: string): Promise<boolean> => {
  const raw = localStorage.getItem(pendingKey(userId));
  if (!raw) {
    return true;
  }
  await saveSettings(userId, JSON.parse(raw) as Omit<ServerSettings, 'saved'>);
  return localStorage.getItem(pendingKey(userId)) === null;
};

// hasPendingSettings reports whether settings were saved offline.
export const hasPendingSettings = (userId: string): boolean =>
  localStorage.getItem(pendingKey(userId)) !== null;
