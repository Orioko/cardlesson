import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onSynced, startBackgroundSync } from '../api/backgroundSync';
import { applyUserSettingsForCurrentUser } from '../utils/applyUserSettings';
import { getUserId, onAuthChange } from '../utils/localAuth';
import { fetchWords } from '../utils/wordsApi';
import { WordsContext, type WordData } from './WordsContext';

interface WordsProviderProps {
  children: React.ReactNode;
}

export const WordsProvider = ({ children }: WordsProviderProps) => {
  const [words, setWords] = useState<WordData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  // Number of the latest request: a response to a stale one (for example, from the previous profile) is dropped.
  const requestIdRef = useRef(0);

  // silent is a background refresh after changes: no loading screen, so pages
  // (timer, spelling) keep their progress. A full load happens only on sign-in and profile switch.
  const loadWords = useCallback(async (silent: boolean) => {
    const requestId = ++requestIdRef.current;
    if (!getUserId()) {
      setWords([]);
      setLoading(false);
      return;
    }
    if (!silent) {
      setLoading(true);
    }

    try {
      const loadedWords = await fetchWords();
      if (requestId === requestIdRef.current) {
        setWords(loadedWords);
      }
    } catch (error) {
      console.error('Failed to load words:', error);
      // a background refresh keeps what is already shown
      if (requestId === requestIdRef.current && !silent) {
        setWords([]);
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    return onAuthChange((user) => {
      if (user) {
        void applyUserSettingsForCurrentUser();
      }
      void loadWords(false);
    });
  }, [loadWords]);

  const refreshWords = useCallback(() => loadWords(true), [loadWords]);

  // Offline changes are sent in the background, then the dictionary reloads from the server.
  useEffect(() => {
    const stop = startBackgroundSync();
    const offSynced = onSynced(() => void loadWords(true));
    return () => {
      stop();
      offSynced();
    };
  }, [loadWords]);

  return (
    <WordsContext.Provider value={{ words, loading, refreshWords }}>
      {children}
    </WordsContext.Provider>
  );
};
