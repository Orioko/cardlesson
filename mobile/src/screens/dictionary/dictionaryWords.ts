import { LANGS, type Lang } from '../../../../shared/types/lang';
import type { Word } from '../../../../shared/types/word';

export type WordFormValues = Record<Lang, string>;

export interface Translation {
  lang: Lang;
  value: string;
}

export interface CardFaces {
  front: string;
  translations: Translation[];
}

const MIN_FILLED_LANGUAGES = 2;

export const filterWords = (words: Word[], query: string): Word[] => {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return words;
  }
  return words.filter((word) =>
    [
      word.ru,
      word.en,
      word.ko,
      word.translations?.ru,
      word.translations?.en,
      word.translations?.ko,
    ].some((value) => value?.toLowerCase().includes(needle))
  );
};

export const getCardFaces = (word: Word, frontLang: Lang): CardFaces => ({
  front: word[frontLang]?.trim() || word.ru || word.en || word.ko,
  translations: LANGS.filter((lang) => lang !== frontLang)
    .map((lang) => ({ lang, value: word[lang]?.trim() || '' }))
    .filter((translation) => translation.value),
});

export const hasEnoughLanguages = (values: WordFormValues, langs: Lang[]): boolean =>
  langs.filter((lang) => values[lang].trim()).length >= MIN_FILLED_LANGUAGES;
