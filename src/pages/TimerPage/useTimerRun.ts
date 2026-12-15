import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Word } from '../../../shared/types/word';
import {
  handleCorrectAnswer,
  handleIncorrectAnswer,
  handleWordUpdate,
  initializeRepeatState,
  removeWord,
  type RepeatState,
} from '../../../shared/utils/repeatUtils';
import { saveTimerRecord } from '../../utils/timerRecords';

export const TIMER_OPTIONS = [1, 3, 5, 10] as const;

export type TimerOption = (typeof TIMER_OPTIONS)[number];

interface TimerState {
  timeLeft: number;
  isRunning: boolean;
  isFinished: boolean;
}

const IDLE_TIMER: TimerState = { timeLeft: 0, isRunning: false, isFinished: false };

export const useTimerRun = (words: Word[]) => {
  const [selectedTimer, setSelectedTimer] = useState<TimerOption | null>(null);
  const [timerState, setTimerState] = useState<TimerState>(IDLE_TIMER);
  const [repeatState, setRepeatState] = useState<RepeatState | null>(null);
  const [wordsCompleted, setWordsCompleted] = useState<Set<string>>(new Set());
  // The record is saved exactly once per run, by the effect below that sees isFinished.
  const recordSavedRef = useRef(false);

  useEffect(() => {
    if (!timerState.isRunning || timerState.timeLeft <= 0) {
      return;
    }

    const interval = setInterval(() => {
      setTimerState((prev) =>
        prev.timeLeft <= 1
          ? { timeLeft: 0, isRunning: false, isFinished: true }
          : { ...prev, timeLeft: prev.timeLeft - 1 }
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [timerState.isRunning, timerState.timeLeft]);

  useEffect(() => {
    if (!timerState.isFinished || recordSavedRef.current) {
      return;
    }
    recordSavedRef.current = true;
    if (selectedTimer && wordsCompleted.size > 0) {
      saveTimerRecord(selectedTimer, wordsCompleted.size);
    }
  }, [timerState.isFinished, selectedTimer, wordsCompleted]);

  const currentWord = useMemo(() => {
    if (!repeatState || repeatState.currentIndex >= repeatState.wordsQueue.length) {
      return null;
    }
    return repeatState.wordsQueue[repeatState.currentIndex];
  }, [repeatState]);

  useEffect(() => {
    if (
      timerState.isRunning &&
      !timerState.isFinished &&
      (repeatState?.isCompleted === true || (!currentWord && repeatState?.wordsQueue.length === 0))
    ) {
      requestAnimationFrame(() => {
        setTimerState((prev) => ({ ...prev, isRunning: false, isFinished: true }));
      });
    }
  }, [timerState.isRunning, timerState.isFinished, repeatState, currentWord]);

  const start = useCallback(() => {
    if (!selectedTimer) {
      return;
    }
    setTimerState({ timeLeft: selectedTimer * 60, isRunning: true, isFinished: false });
    setRepeatState(initializeRepeatState(words));
    setWordsCompleted(new Set());
    recordSavedRef.current = false;
  }, [selectedTimer, words]);

  const markCorrect = useCallback(() => {
    if (!currentWord || !repeatState) {
      return;
    }
    setRepeatState(handleCorrectAnswer(currentWord, repeatState, words).newState);
    setWordsCompleted((prev) => new Set(prev).add(currentWord.id));
  }, [currentWord, repeatState, words]);

  const markIncorrect = useCallback(() => {
    if (!currentWord || !repeatState) {
      return;
    }
    setRepeatState(handleIncorrectAnswer(currentWord, repeatState).newState);
  }, [currentWord, repeatState]);

  const replaceWord = useCallback((word: Word) => {
    setRepeatState((prev) => prev && handleWordUpdate(word.id, word, prev).newState);
  }, []);

  const dropWord = useCallback((wordId: string) => {
    setWordsCompleted((prev) => {
      const next = new Set(prev);
      next.delete(wordId);
      return next;
    });
    setRepeatState((prev) => prev && removeWord(prev, wordId));
  }, []);

  const reset = useCallback(() => {
    setSelectedTimer(null);
    setTimerState(IDLE_TIMER);
    setRepeatState(null);
    setWordsCompleted(new Set());
  }, []);

  return {
    selectedTimer,
    selectTimer: setSelectedTimer,
    timeLeft: timerState.timeLeft,
    isRunning: timerState.isRunning,
    isFinished: timerState.isFinished,
    currentWord,
    completedCount: wordsCompleted.size,
    start,
    markCorrect,
    markIncorrect,
    replaceWord,
    dropWord,
    reset,
  };
};
