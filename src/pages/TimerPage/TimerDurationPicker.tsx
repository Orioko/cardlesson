import { Button } from 'primereact/button';
import { useTranslation } from 'react-i18next';
import { RecordsButton } from './RecordsButton';
import styles from './TimerPage.module.scss';
import { TIMER_OPTIONS, type TimerOption } from './useTimerRun';

interface TimerDurationPickerProps {
  onSelect: (minutes: TimerOption) => void;
}

export const TimerDurationPicker = ({ onSelect }: TimerDurationPickerProps) => {
  const { t } = useTranslation();

  return (
    <div className={styles.timerSelection}>
      <h2 className={styles.timerTitle}>{t('selectTimerDuration')}</h2>
      <div className={styles.timerOptions}>
        {TIMER_OPTIONS.map((minutes) => (
          <Button
            key={minutes}
            label={`${minutes} ${t('minute', { count: minutes })}`}
            onClick={() => onSelect(minutes)}
            className={styles.timerOption}
          />
        ))}
      </div>
      <RecordsButton />
    </div>
  );
};
