import {
  normalizePracticeSettings,
  type PracticeSettings,
} from '../../../../shared/utils/irregularVerbsPractice';
import { getStorageItem, setStorageItem } from '../../shared/storage/asyncStorage';

const SETTINGS_KEY = 'cardlesson_mobile_verbs_settings';

export const loadPracticeSettings = async (): Promise<PracticeSettings> =>
  normalizePracticeSettings(await getStorageItem<unknown>(SETTINGS_KEY));

export const savePracticeSettings = (settings: PracticeSettings): Promise<void> =>
  setStorageItem(SETTINGS_KEY, settings);
