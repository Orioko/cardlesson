import { ApiError, apiRequest } from '../api/client';
import { getUserId } from '../api/session';

export interface TimerRecord {
  minutes: number;
  wordsCompleted: number;
  date: number;
}

const MAX_RECORDS_PER_DURATION = 5;

// Records survive offline: they queue in the browser and reach the server
// as soon as it is reachable. The last server response is kept too, to show records offline.
const pendingKey = (userId: string): string => `timer_records_pending_${userId}`;
const cacheKey = (userId: string): string => `timer_records_cache_${userId}`;

const isNetworkError = (error: unknown): boolean => error instanceof ApiError && error.status === 0;

const readList = (key: string): TimerRecord[] => {
  try {
    const raw = localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as TimerRecord[]) : [];
  } catch {
    return [];
  }
};

const writeList = (key: string, list: TimerRecord[]): void => {
  try {
    if (list.length > 0) {
      localStorage.setItem(key, JSON.stringify(list));
    } else {
      localStorage.removeItem(key);
    }
  } catch {
    // without localStorage the records are simply not remembered
  }
};

const groupByMinutes = (records: TimerRecord[]): Record<number, TimerRecord[]> => {
  const result: Record<number, TimerRecord[]> = {};
  for (const record of records) {
    (result[record.minutes] ??= []).push(record);
  }
  for (const minutes of Object.keys(result)) {
    result[Number(minutes)] = result[Number(minutes)]
      .sort((a, b) => b.date - a.date)
      .slice(0, MAX_RECORDS_PER_DURATION);
  }
  return result;
};

// The server keeps the last 5 results for each timer duration.
export const getTimerRecords = async (): Promise<Record<number, TimerRecord[]>> => {
  const userId = getUserId();
  if (!userId) {
    return {};
  }
  let fromServer: TimerRecord[];
  try {
    const data = await apiRequest<Record<string, TimerRecord[]>>('GET', '/api/timer-records');
    fromServer = Object.values(data ?? {}).flat();
    writeList(cacheKey(userId), fromServer);
  } catch (error) {
    if (!isNetworkError(error)) {
      throw error;
    }
    fromServer = readList(cacheKey(userId));
  }
  return groupByMinutes([...fromServer, ...readList(pendingKey(userId))]);
};

// flushPendingTimerRecords sends records made offline.
export const flushPendingTimerRecords = async (): Promise<void> => {
  const userId = getUserId();
  if (!userId) {
    return;
  }
  const left: TimerRecord[] = [];
  for (const record of readList(pendingKey(userId))) {
    try {
      await apiRequest<void>('POST', '/api/timer-records', record);
    } catch (error) {
      if (isNetworkError(error)) {
        left.push(record); // only network errors are retried; a record the server rejected is dropped
      }
    }
  }
  writeList(pendingKey(userId), left);
};

// saveTimerRecord does not wait for the response: the network must not stall the timer.
export const saveTimerRecord = (minutes: number, wordsCompleted: number): void => {
  const userId = getUserId();
  if (!userId) {
    return;
  }
  const record: TimerRecord = { minutes, wordsCompleted, date: Date.now() };
  apiRequest<void>('POST', '/api/timer-records', record).catch((error) => {
    if (isNetworkError(error)) {
      writeList(pendingKey(userId), [...readList(pendingKey(userId)), record]);
      return;
    }
    console.error('Failed to save timer record:', error);
  });
};

export const clearTimerRecords = async (): Promise<void> => {
  const userId = getUserId();
  if (!userId) {
    return;
  }
  await apiRequest<void>('DELETE', '/api/timer-records');
  writeList(pendingKey(userId), []);
  writeList(cacheKey(userId), []);
};

// hasPendingTimerRecords reports whether some records have not reached the server.
export const hasPendingTimerRecords = (): boolean => {
  const userId = getUserId();
  return Boolean(userId) && readList(pendingKey(userId as string)).length > 0;
};
