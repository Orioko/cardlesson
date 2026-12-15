import {
  VERB_FORMS,
  VERB_SESSION_SIZES,
  type VerbForm,
} from '../../../shared/utils/irregularVerbsPractice';

const SETTINGS_KEY = 'verbs_practice_settings';

export interface PracticeSettings {
  forms: VerbForm[];
  size: number;
}

export const loadSettings = (): PracticeSettings => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<PracticeSettings>) : {};
    const forms = (parsed.forms ?? []).filter((f): f is VerbForm => VERB_FORMS.includes(f));
    const size = VERB_SESSION_SIZES.includes(parsed.size as 0) ? (parsed.size as number) : 10;
    return { forms: forms.length > 0 ? forms : ['past', 'participle'], size };
  } catch {
    return { forms: ['past', 'participle'], size: 10 };
  }
};

export const saveSettings = (settings: PracticeSettings): void => {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // without localStorage the choice is simply not remembered
  }
};
