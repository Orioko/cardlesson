import {
  normalizePracticeSettings,
  type PracticeSettings,
} from '../../../shared/utils/irregularVerbsPractice';

const SETTINGS_KEY = 'verbs_practice_settings';

export const loadSettings = (): PracticeSettings => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return normalizePracticeSettings(raw ? JSON.parse(raw) : null);
  } catch {
    return normalizePracticeSettings(null);
  }
};

export const saveSettings = (settings: PracticeSettings): void => {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // without localStorage the choice is simply not remembered
  }
};
