import { SelectButton } from 'primereact/selectbutton';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Footer from '../../components/Footer';
import Header from '../../components/Header';
import styles from './VerbsPage.module.scss';
import { VerbsPractice } from './VerbsPractice';
import { VerbsTable } from './VerbsTable';

type Tab = 'practice' | 'table';

const VerbsPage = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('practice');
  const tabOptions = [
    { label: t('verbsPractice'), value: 'practice' },
    { label: t('verbsTable'), value: 'table' },
  ];

  return (
    <div className={styles.container}>
      <Header title={t('irregularVerbs')} showNavigation={true} />
      <div className={styles.content}>
        <SelectButton
          value={tab}
          options={tabOptions}
          onChange={(e) => {
            if (e.value) {
              setTab(e.value as Tab);
            }
          }}
          allowEmpty={false}
          className={styles.tabs}
        />
        {/* обе вкладки остаются смонтированными: подсмотреть в таблицу, не сбросив тренировку */}
        <div className={tab === 'practice' ? styles.tabPanel : styles.hidden}>
          <VerbsPractice />
        </div>
        <div className={tab === 'table' ? styles.tabPanel : styles.hidden}>
          <VerbsTable />
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default VerbsPage;
