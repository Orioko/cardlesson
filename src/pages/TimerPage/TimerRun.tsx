import { Button } from 'primereact/button';
import { useTranslation } from 'react-i18next';
import type { Word } from '../../../shared/types/word';
import WordCard from '../../components/WordCard';
import type { WordCardProps } from '../../components/WordCard/types';
import { useTimeFormatter } from '../../hooks/useTimeFormatter';
import styles from './TimerPage.module.scss';

interface TimerRunProps {
  timeLeft: number;
  word: Word;
  completed: number;
  total: number;
  onCorrect: () => void;
  onIncorrect: () => void;
  onEdit: WordCardProps['onEdit'];
  onDelete: WordCardProps['onDelete'];
}

export const TimerRun = ({
  timeLeft,
  word,
  completed,
  total,
  onCorrect,
  onIncorrect,
  onEdit,
  onDelete,
}: TimerRunProps) => {
  const { t } = useTranslation();
  const { formatTime } = useTimeFormatter();

  return (
    <>
      <div className={styles.timerWrapper}>
        <div className={styles.timerDisplay}>
          <span className={styles.timerText}>{formatTime(timeLeft)}</span>
        </div>
      </div>
      <div className={styles.cardWrapper}>
        <WordCard
          key={word.id}
          wordId={word.id}
          wordData={{ ru: word.ru, en: word.en, ko: word.ko, translations: word.translations }}
          showActions={true}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </div>
      <div className={styles.actions}>
        <Button
          icon="pi pi-check"
          onClick={onCorrect}
          className={styles.correctButton}
          size="large"
          rounded
          aria-label={t('correct')}
          title={t('correct')}
        />
        <Button
          icon="pi pi-times"
          onClick={onIncorrect}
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
            {t('progress', { current: completed, total })}
          </span>
        </div>
      </div>
    </>
  );
};
