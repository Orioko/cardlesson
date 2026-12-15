import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import Footer from '../../components/Footer';
import Header from '../../components/Header';
import styles from './TimerPage.module.scss';

export const TimerLayout = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation();

  return (
    <div className={styles.timerContainer}>
      <Header title={t('timer')} showNavigation={true} />
      <div className={styles.content}>{children}</div>
      <Footer />
    </div>
  );
};
