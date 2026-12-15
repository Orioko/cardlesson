import { Button } from 'primereact/button';
import type { KeyboardEvent } from 'react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getFrontCardLanguage } from '../../utils/frontCardLanguageStorage';
import { LANGS } from './constants';
import type { Lang, WordCardProps } from './types';
import { getFilledLanguages, getFrontLanguage } from './utils';
import styles from './WordCard.module.scss';

const WordCard = ({
  wordKey,
  wordData,
  wordId,
  onEdit,
  onDelete,
  showActions = false,
  displayLang,
}: WordCardProps) => {
  const { t, i18n } = useTranslation();
  const [isFlipped, setIsFlipped] = useState(false);
  const [frontCardLanguageUpdate, setFrontCardLanguageUpdate] = useState(0);

  useEffect(() => {
    const handleFrontCardLanguageChange = () => {
      setFrontCardLanguageUpdate((prev) => prev + 1);
    };

    window.addEventListener('frontCardLanguageChanged', handleFrontCardLanguageChange);
    return () => {
      window.removeEventListener('frontCardLanguageChanged', handleFrontCardLanguageChange);
    };
  }, []);

  const frontLang = useMemo(() => {
    return getFrontLanguage(wordData, displayLang, wordId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordData, displayLang, wordId, frontCardLanguageUpdate]);

  const { front, back } = useMemo(() => {
    if (wordData) {
      const filled = getFilledLanguages(wordData);
      if (!filled.length || !frontLang) {
        return { front: '', back: {} as Partial<Record<Lang, string>> };
      }

      const backEntries = filled.map((l) => [l, wordData[l].trim()] as const);

      const frontText = wordData[frontLang]?.trim() || '';
      const savedFrontLang = getFrontCardLanguage();
      // The word has no value in the chosen language: show a note and the word in Russian,
      // or in any filled language if Russian is missing too.
      const fallbackWord =
        wordData.ru?.trim() || backEntries.find(([, value]) => Boolean(value))?.[1] || '';

      let displayText = frontText;
      if (!frontText && savedFrontLang !== null && frontLang === savedFrontLang && fallbackWord) {
        displayText = `${t('translationNotSpecified')} (${fallbackWord})`;
      }

      return {
        front: displayText,
        back: Object.fromEntries(backEntries) as Partial<Record<Lang, string>>,
      };
    }

    if (wordKey) {
      const currentLang = (i18n.resolvedLanguage || i18n.language || 'en') as Lang;
      const frontText = t(`words.${wordKey}.${currentLang}`, { defaultValue: '' }) as string;

      const backTranslations = LANGS.reduce<Partial<Record<Lang, string>>>((acc, l) => {
        const translation = t(`words.${wordKey}.${l}`, { defaultValue: '' }) as string;
        if (translation) {
          acc[l] = translation;
        }
        return acc;
      }, {});

      return { front: frontText, back: backTranslations };
    }

    return { front: '', back: {} as Partial<Record<Lang, string>> };
  }, [wordData, wordKey, i18n.resolvedLanguage, i18n.language, t, frontLang]);

  const handleFlip = useCallback(() => {
    setIsFlipped((s) => !s);
  }, []);
  const handleCardClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      if (target.closest(`.${styles.actions}`)) {
        return;
      }

      handleFlip();
    },
    [handleFlip]
  );

  const stopPropagation = useCallback(
    (
      e:
        | React.MouseEvent<HTMLElement>
        | React.PointerEvent<HTMLElement>
        | React.KeyboardEvent<HTMLElement>
    ) => {
      e.preventDefault();
      e.stopPropagation();
    },
    []
  );

  const handleEdit = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (wordId && wordData && onEdit) {
        onEdit(wordId, wordData);
      }
    },
    [wordId, wordData, onEdit]
  );

  const handleDelete = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (wordId && onDelete) {
        onDelete(wordId);
      }
    },
    [wordId, onDelete]
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleFlip();
      }
    },
    [handleFlip]
  );

  return (
    <div className={styles.cardContainer}>
      {showActions && wordId && (
        <div
          className={styles.actions}
          onClick={stopPropagation}
          onMouseDown={stopPropagation}
          onPointerDown={stopPropagation}
        >
          {onEdit && wordData && (
            <Button
              icon="pi pi-pencil"
              onClick={handleEdit}
              onMouseDown={stopPropagation}
              onPointerDown={stopPropagation}
              aria-label={t('edit')}
              title={t('edit')}
              className={styles.editButton}
              rounded
              text
              severity="secondary"
            />
          )}
          {onDelete && (
            <Button
              icon="pi pi-times"
              onClick={handleDelete}
              onMouseDown={stopPropagation}
              onPointerDown={stopPropagation}
              aria-label={t('delete')}
              title={t('delete')}
              className={styles.deleteButton}
              rounded
              text
              severity="danger"
            />
          )}
        </div>
      )}
      <div
        className={styles.card}
        onClick={handleCardClick}
        role="button"
        tabIndex={0}
        onKeyDown={handleKeyDown}
      >
        <div className={`${styles.cardInner} ${isFlipped ? styles.flipped : ''}`}>
          <div className={styles.cardFront}>
            <div className={styles.word}>{front || wordKey || ''}</div>
          </div>
          <div className={styles.cardBack}>
            <div className={styles.translations}>
              {(Object.keys(back) as Lang[]).map((lang) => (
                <div key={lang} className={styles.translation}>
                  <span className={styles.langLabel}>{lang.toUpperCase()}:</span>
                  <span className={styles.translationText}>{back[lang]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WordCard;
