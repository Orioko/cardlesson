import { useTranslation } from 'react-i18next';
import GradientButton from '../../components/GradientButton';
import { useTimeFormatter } from '../../hooks/useTimeFormatter';
import styles from './TimerPage.module.scss';

interface TimerReadyProps {
  seconds: number;
  onStart: () => void;
}

export const TimerReady = ({ seconds, onStart }: TimerReadyProps) => {
  const { t } = useTranslation();
  const { formatTime } = useTimeFormatter();

  return (
    <div className={styles.readyState}>
      <div className={styles.timerDisplay}>
        <span className={styles.timerText}>{formatTime(seconds)}</span>
      </div>
      <GradientButton
        icon="pi pi-play"
        label={t('startTimer')}
        onClick={onStart}
        className={styles.startButton}
      />
    </div>
  );
};
