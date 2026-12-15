import { useTranslation } from 'react-i18next';
import GradientButton from '../../components/GradientButton';
import { RecordsButton } from './RecordsButton';
import styles from './TimerPage.module.scss';

interface TimerResultsProps {
  completed: number;
  remaining: number;
  onRestart: () => void;
}

export const TimerResults = ({ completed, remaining, onRestart }: TimerResultsProps) => {
  const { t } = useTranslation();

  return (
    <div className={styles.finishedState}>
      <h2 className={styles.finishedTitle}>{t('timerFinished')}</h2>
      <p className={styles.encouragementText}>{t('greatJobKeepGoing')}</p>
      <div className={styles.stats}>
        <div className={styles.statItem}>
          <span className={styles.statLabel}>{t('wordsCompleted')}</span>
          <span className={styles.statValue}>{completed}</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statLabel}>{t('wordsRemaining')}</span>
          <span className={styles.statValue}>{remaining}</span>
        </div>
      </div>
      <div className={styles.finishedActions}>
        <GradientButton
          icon="pi pi-refresh"
          label={t('startAgain')}
          onClick={onRestart}
          className={styles.resetButton}
        />
        <RecordsButton />
      </div>
    </div>
  );
};
