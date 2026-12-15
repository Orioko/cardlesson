import { useMemo, useState } from 'react';
import { Animated, Easing } from 'react-native';
import type { Lang } from '../../../../shared/types/lang';
import type { Word } from '../../../../shared/types/word';
import type { WordFormValues } from './dictionaryWords';

const EMPTY_FORM: WordFormValues = { ru: '', en: '', ko: '' };

const OPEN_SPRING = { damping: 18, mass: 0.8, stiffness: 180, useNativeDriver: true } as const;

const pulse = (value: Animated.Value, to: number, back: number) =>
  Animated.sequence([
    Animated.timing(value, { toValue: to, duration: 90, useNativeDriver: true }),
    Animated.timing(value, { toValue: 1, duration: back, useNativeDriver: true }),
  ]);

export const useWordForm = () => {
  const [values, setValues] = useState<WordFormValues>(EMPTY_FORM);
  const [editingWordId, setEditingWordId] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [openProgress] = useState(() => new Animated.Value(0));
  const [buttonScale] = useState(() => new Animated.Value(1));

  const clear = () => {
    setValues(EMPTY_FORM);
    setEditingWordId(null);
    setIsVisible(false);
  };

  const close = () => {
    setIsAnimating(true);
    Animated.parallel([
      Animated.timing(buttonScale, { toValue: 0.97, duration: 90, useNativeDriver: true }),
      Animated.timing(openProgress, {
        toValue: 0,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      buttonScale.setValue(1);
      clear();
      setIsAnimating(false);
    });
  };

  const open = () => {
    setIsAnimating(true);
    setIsVisible(true);
    openProgress.setValue(0);
    Animated.parallel([
      pulse(buttonScale, 0.96, 140),
      Animated.spring(openProgress, { toValue: 1, ...OPEN_SPRING }),
    ]).start(() => setIsAnimating(false));
  };

  const toggle = (onOpen: () => void) => {
    if (isAnimating) {
      return;
    }
    if (isVisible) {
      close();
      return;
    }
    onOpen();
    open();
  };

  const startEdit = (word: Word) => {
    setValues({ ru: word.ru, en: word.en, ko: word.ko });
    setEditingWordId(word.id);
    if (isVisible) {
      openProgress.setValue(1);
      return;
    }
    setIsVisible(true);
    openProgress.setValue(0);
    Animated.spring(openProgress, { toValue: 1, ...OPEN_SPRING }).start();
  };

  const setField = (lang: Lang, value: string) => {
    setValues((prev) => ({ ...prev, [lang]: value }));
  };

  const animatedStyle = useMemo(
    () => ({
      opacity: openProgress,
      transform: [
        { translateY: openProgress.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] }) },
        { scale: openProgress.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1] }) },
      ],
    }),
    [openProgress]
  );

  return {
    values,
    editingWordId,
    isVisible,
    isAnimating,
    animatedStyle,
    buttonScale,
    toggle,
    startEdit,
    setField,
    clear,
  };
};
