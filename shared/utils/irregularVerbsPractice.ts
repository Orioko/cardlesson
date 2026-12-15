import type { IrregularVerb } from '../constants/irregularVerbs';
import { shuffleArray } from './repeatUtils';

export type VerbForm = 'base' | 'past' | 'participle';

export const VERB_FORMS: readonly VerbForm[] = ['base', 'past', 'participle'];

// How many verbs a session takes; 0 means all.
export const VERB_SESSION_SIZES = [10, 20, 0] as const;

export const VERB_FORM_LABEL_KEYS: Record<VerbForm, string> = {
  base: 'verbFormBase',
  past: 'verbFormPast',
  participle: 'verbFormParticiple',
};

export interface PracticeSettings {
  forms: VerbForm[];
  size: number;
}

export const DEFAULT_PRACTICE_SETTINGS: PracticeSettings = {
  forms: ['past', 'participle'],
  size: 10,
};

const isSessionSize = (value: unknown): value is number =>
  VERB_SESSION_SIZES.some((size) => size === value);

export const normalizePracticeSettings = (stored: unknown): PracticeSettings => {
  const { forms, size } = (stored ?? {}) as { forms?: unknown; size?: unknown };
  const validForms = Array.isArray(forms) ? VERB_FORMS.filter((form) => forms.includes(form)) : [];
  return {
    forms: validForms.length > 0 ? validForms : [...DEFAULT_PRACTICE_SETTINGS.forms],
    size: isSessionSize(size) ? size : DEFAULT_PRACTICE_SETTINGS.size,
  };
};

const normalize = (value: string): string => value.trim().toLowerCase().replace(/\s+/g, ' ');

export const getFormVariants = (expected: string): string[] =>
  expected.split('/').map(normalize).filter(Boolean);

// isVerbFormCorrect accepts any alternative, and several at once
// ("was/were", "was, were", "was or were") as long as each of them is correct.
export const isVerbFormCorrect = (answer: string, expected: string): boolean => {
  const variants = getFormVariants(expected);
  const parts = normalize(answer)
    .split(/\s*(?:\/|,|\bor\b)\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.length > 0 && parts.every((part) => variants.includes(part));
};

export type VerbAnswers = Partial<Record<VerbForm, string>>;
export type VerbCheck = Partial<Record<VerbForm, boolean>>;

export const checkVerbAnswers = (
  verb: IrregularVerb,
  forms: readonly VerbForm[],
  answers: VerbAnswers
): VerbCheck => {
  const result: VerbCheck = {};
  for (const form of forms) {
    result[form] = isVerbFormCorrect(answers[form] ?? '', verb[form]);
  }
  return result;
};

export const isCheckPassed = (check: VerbCheck): boolean =>
  Object.values(check).every((ok) => ok === true);

export const getVerbTranslation = (verb: IrregularVerb, appLanguage: string): string =>
  appLanguage === 'ko' ? verb.ko : verb.ru;

export interface VerbSession {
  queue: IrregularVerb[]; // the first one is the current verb; a mistake sends it to the end
  total: number;
  correctCount: number;
  mistakes: IrregularVerb[];
}

export const createVerbSession = (verbs: readonly IrregularVerb[], size: number): VerbSession => {
  const shuffled = shuffleArray([...verbs]);
  const queue = size > 0 ? shuffled.slice(0, size) : shuffled;
  return { queue, total: queue.length, correctCount: 0, mistakes: [] };
};

export const answerVerbSession = (session: VerbSession, correct: boolean): VerbSession => {
  const [current, ...rest] = session.queue;
  if (!current) {
    return session;
  }
  if (correct) {
    return { ...session, queue: rest, correctCount: session.correctCount + 1 };
  }
  const mistakes = session.mistakes.some((v) => v.base === current.base)
    ? session.mistakes
    : [...session.mistakes, current];
  return { ...session, queue: [...rest, current], mistakes };
};

export const searchVerbs = (
  verbs: readonly IrregularVerb[],
  query: string
): readonly IrregularVerb[] => {
  const q = normalize(query);
  if (!q) {
    return verbs;
  }
  return verbs.filter((verb) =>
    [verb.base, verb.past, verb.participle, verb.ru, verb.ko].some((value) =>
      value.toLowerCase().includes(q)
    )
  );
};
