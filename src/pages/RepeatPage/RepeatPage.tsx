import { Button } from 'primereact/button';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import AddWordForm from '../../components/AddWordForm';
import Footer from '../../components/Footer';
import Header from '../../components/Header';
import { EmptyState, LoadingState } from '../../components/PageStates';
import WordCard from '../../components/WordCard';
import { useWordEdit } from '../../hooks/useWordEdit';
import { useWordsContext } from '../../hooks/useWordsContext';
import {
  handleCorrectAnswer,
  handleIncorrectAnswer,
  handleWordUpdate,
  initializeRepeatState,
  resetRepeatState,
  type RepeatState,
} from '../../../shared/utils/repeatUtils';
import styles from './RepeatPage.module.scss';

const RepeatPageContent = () => {
  const { t } = useTranslation();
  const { words, refreshWords } = useWordsContext();

  const [repeatState, setRepeatState] = useState<RepeatState>(() => initializeRepeatState(words));

  const currentWord = useMemo(() => {
    if (
      repeatState.wordsQueue.length === 0 ||
      repeatState.currentIndex >= repeatState.wordsQueue.length
    ) {
      return null;
    }
    return repeatState.wordsQueue[repeatState.currentIndex];
  }, [repeatState.wordsQueue, repeatState.currentIndex]);

  const handleCorrect = useCallback(() => {
    const result = handleCorrectAnswer(currentWord, repeatState, words);
    setRepeatState(result.newState);
    if (result.shouldComplete) {
      return;
    }
  }, [currentWord, repeatState, words]);

  const handleIncorrect = useCallback(() => {
    const result = handleIncorrectAnswer(currentWord, repeatState);
    setRepeatState(result.newState);
  }, [currentWord, repeatState]);

  const handleRepeatAgain = useCallback(() => {
    setRepeatState(resetRepeatState(words));
  }, [words]);

  const { showEditForm, editingWord, handleEditWord, handleWordSaved, handleCloseEditForm } =
    useWordEdit({
      onWordSaved: (updatedWord) => {
        const result = handleWordUpdate(updatedWord.id, updatedWord, repeatState);
        setRepeatState(result.newState);
        // refresh the shared list so the edit shows in the dictionary too
        void refreshWords();
      },
    });

  if (words.length === 0) {
    return <EmptyState title={t('repeat')} containerClassName={styles.repeatContainer} />;
  }

  if (repeatState.isCompleted) {
    return (
      <div className={styles.repeatContainer}>
        <Header title={t('repeat')} showNavigation={true} />
        <div className={styles.content}>
          <div className={styles.finishedState}>
            <p>{t('allWordsCompleted')}</p>
            <Button
              icon="pi pi-refresh"
              label={t('repeatAgain')}
              onClick={handleRepeatAgain}
              className={styles.repeatButton}
              text
            />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!currentWord) {
    return <LoadingState title={t('repeat')} containerClassName={styles.repeatContainer} />;
  }

  return (
    <div className={styles.repeatContainer}>
      <Header title={t('repeat')} showNavigation={true} />
      <div className={styles.content}>
        <div className={styles.cardWrapper}>
          <WordCard
            key={currentWord.id}
            wordId={currentWord.id}
            wordData={{
              ru: currentWord.ru,
              en: currentWord.en,
              ko: currentWord.ko,
              translations: currentWord.translations,
            }}
            showActions={true}
            onEdit={handleEditWord}
          />
        </div>
        <div className={styles.actions}>
          <Button
            icon="pi pi-check"
            onClick={handleCorrect}
            className={styles.correctButton}
            size="large"
            rounded
            aria-label={t('correct')}
            title={t('correct')}
          />
          <Button
            icon="pi pi-times"
            onClick={handleIncorrect}
            className={styles.incorrectButton}
            size="large"
            rounded
            aria-label={t('repeatWord')}
            title={t('repeatWord')}
          />
        </div>
        <div className={styles.progress}>
          <div className={styles.progressText}>
            <span className={styles.progressMain}>
              {t('progress', {
                current: repeatState.correctWords.size,
                total: words.length,
              })}
            </span>
            <div className={styles.stats}>
              <span className={styles.progressSecondary}>
                {t('correctCount', { count: repeatState.correctWords.size })}
              </span>
              <span className={styles.progressSecondary}>
                {t('incorrectCount', { count: repeatState.incorrectWords.size })}
              </span>
            </div>
          </div>
        </div>
      </div>
      <Footer />
      <AddWordForm
        visible={showEditForm}
        onHide={handleCloseEditForm}
        onWordAdded={handleWordSaved}
        editWordId={editingWord?.id}
        editWordData={editingWord?.data}
      />
    </div>
  );
};

const RepeatPage = () => {
  const { t } = useTranslation();
  const { words, loading } = useWordsContext();
  const wordsKey = useMemo(() => words.map((w) => w.id).join(','), [words]);

  if (loading) {
    return <LoadingState title={t('repeat')} containerClassName={styles.repeatContainer} />;
  }

  return <RepeatPageContent key={wordsKey} />;
};

export default RepeatPage;
