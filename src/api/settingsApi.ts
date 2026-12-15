import type { Lang } from '../components/WordCard/types';
import { ApiError } from '../../shared/api/client';
import { apiRequest } from './client';

export interface ServerSettings {
  appLanguage: Lang;
  frontCardLanguage: Lang | null;
  selectedLanguages: Lang[];
  backupReminder?: boolean;
  // false means the user has not saved settings yet and the values are defaults
  saved?: boolean;
}

export const fetchSettings = (): Promise<ServerSettings> => apiRequest('GET', '/api/settings');

export const saveSettingsToServer = (
  settings: Omit<ServerSettings, 'saved'>
): Promise<ServerSettings> => apiRequest('PUT', '/api/settings', settings);

const pendingKey = (userId: string): string => `settings_pending_${userId}`;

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

export const flushPendingSettings = async (userId: string): Promise<boolean> => {
  const raw = localStorage.getItem(pendingKey(userId));
  if (!raw) {
    return true;
  }
  await saveSettings(userId, JSON.parse(raw) as Omit<ServerSettings, 'saved'>);
  return localStorage.getItem(pendingKey(userId)) === null;
};

export const hasPendingSettings = (userId: string): boolean =>
  localStorage.getItem(pendingKey(userId)) !== null;
