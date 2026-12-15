import { dedupeWords } from './wordsApi';

export interface CheckDuplicatesResult {
  duplicatesCount: number;
  uniqueWordsCount: number;
}

export const checkAndRemoveDuplicates = (): Promise<CheckDuplicatesResult> => dedupeWords();
