import { dedupeWords } from './wordsApi';

export interface CheckDuplicatesResult {
  duplicatesCount: number;
  uniqueWordsCount: number;
}

// The server finds and removes repeats; the newest of equal words stays.
export const checkAndRemoveDuplicates = (): Promise<CheckDuplicatesResult> => dedupeWords();
