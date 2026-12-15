import i18n from '../i18n';
import { getUserId } from '../api/session';
import { fetchSettings, flushPendingSettings, type ServerSettings } from '../api/settingsApi';
import { getAppLanguage } from './appLanguageStorage';
import { setBackupReminderLocal } from './wordsBackup';
import { getUserScopedStorageKey } from './userSettingsScope';

// Settings live on the server, and localStorage keeps a copy
// that screens read synchronously (getSelectedLanguages and the like), as before.
export const writeLocalSettings = (settings: ServerSettings): void => {
  const appKey = getUserScopedStorageKey('app_language');
  const frontKey = getUserScopedStorageKey('front_card_language');
  const langsKey = getUserScopedStorageKey('selected_languages');
  if (!appKey || !frontKey || !langsKey) {
    return;
  }
  localStorage.setItem(appKey, settings.appLanguage);
  localStorage.setItem(langsKey, JSON.stringify(settings.selectedLanguages));
  setBackupReminderLocal(Boolean(settings.backupReminder));
  if (settings.frontCardLanguage) {
    localStorage.setItem(frontKey, settings.frontCardLanguage);
  } else {
    localStorage.removeItem(frontKey);
  }
};

export const applyUserSettingsForCurrentUser = async (): Promise<void> => {
  const userId = getUserId();

  if (!userId) {
    return;
  }

  try {
    // settings saved offline go first: they are newer than the server ones
    if (await flushPendingSettings(userId)) {
      writeLocalSettings(await fetchSettings());
    }
  } catch (error) {
    // the server is unreachable: the settings saved in the browser last time stay
    console.error('Failed to load settings from server:', error);
  }

  const appLanguage = getAppLanguage();

  if (i18n.language !== appLanguage) {
    await i18n.changeLanguage(appLanguage);
  }

  window.dispatchEvent(new CustomEvent('selectedLanguagesChanged'));
  window.dispatchEvent(new CustomEvent('frontCardLanguageChanged'));
};
