import { useTranslation } from 'react-i18next';
import AddWordForm from '../../components/AddWordForm';
import ConfirmDialog from '../../components/ConfirmDialog';
import { EmptyState, LoadingState } from '../../components/PageStates';
import { useWordActions } from '../../hooks/useWordActions';
import { useWordEdit } from '../../hooks/useWordEdit';
import { useWordsContext } from '../../hooks/useWordsContext';
import { TimerDurationPicker } from './TimerDurationPicker';
import { TimerLayout } from './TimerLayout';
import styles from './TimerPage.module.scss';
import { TimerReady } from './TimerReady';
import { TimerResults } from './TimerResults';
import { TimerRun } from './TimerRun';
import { useTimerRun } from './useTimerRun';

const TimerPageContent = () => {
  const { t } = useTranslation();
  const { words, refreshWords } = useWordsContext();
  const run = useTimerRun(words);

  const { showEditForm, editingWord, handleEditWord, handleWordSaved, handleCloseEditForm } =
    useWordEdit({
      onWordSaved: (updatedWord) => {
        run.replaceWord(updatedWord);
        void refreshWords();
      },
    });

  const { deletingWordId, handleDelete, confirmDelete, cancelDelete } = useWordActions({
    onWordUpdated: refreshWords,
  });

  if (words.length === 0) {
    return <EmptyState title={t('timer')} containerClassName={styles.timerContainer} />;
  }

  if (!run.selectedTimer) {
    return (
      <TimerLayout>
        <TimerDurationPicker onSelect={run.selectTimer} />
      </TimerLayout>
    );
  }

  if (run.isFinished) {
    return (
      <TimerLayout>
        <TimerResults
          completed={run.completedCount}
          remaining={words.length - run.completedCount}
          onRestart={run.reset}
        />
      </TimerLayout>
    );
  }

  if (!run.isRunning) {
    return (
      <TimerLayout>
        <TimerReady seconds={run.selectedTimer * 60} onStart={run.start} />
      </TimerLayout>
    );
  }

  if (!run.currentWord) {
    return <LoadingState title={t('timer')} containerClassName={styles.timerContainer} />;
  }

  return (
    <TimerLayout>
      <TimerRun
        timeLeft={run.timeLeft}
        word={run.currentWord}
        completed={run.completedCount}
        total={words.length}
        onCorrect={run.markCorrect}
        onIncorrect={run.markIncorrect}
        onEdit={handleEditWord}
        onDelete={handleDelete}
      />
      <AddWordForm
        visible={showEditForm}
        onHide={handleCloseEditForm}
        onWordAdded={handleWordSaved}
        editWordId={editingWord?.id}
        editWordData={editingWord?.data}
      />
      <ConfirmDialog
        visible={Boolean(deletingWordId)}
        onHide={cancelDelete}
        onConfirm={() => confirmDelete(run.dropWord)}
      />
    </TimerLayout>
  );
};

const TimerPage = () => {
  const { t } = useTranslation();
  const { loading } = useWordsContext();

  if (loading) {
    return <LoadingState title={t('timer')} containerClassName={styles.timerContainer} />;
  }

  // No key from the word list: a running timer keeps its own queue, and deleting or editing a word
  // must not reset its progress.
  return <TimerPageContent />;
};

export default TimerPage;
