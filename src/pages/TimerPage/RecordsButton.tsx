import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import WhiteButton from '../../components/WhiteButton';
import styles from './TimerPage.module.scss';

export const RecordsButton = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <WhiteButton
      onClick={() => navigate('/records')}
      icon="pi pi-sparkles"
      label={t('records')}
      className={styles.recordsButton}
    />
  );
};
