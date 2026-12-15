import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IRREGULAR_VERBS } from '../../../shared/constants/irregularVerbs';
import { getVerbTranslation, searchVerbs } from '../../../shared/utils/irregularVerbsPractice';
import styles from './VerbsPage.module.scss';
import { useSpeakVerb } from './useSpeakVerb';

export const VerbsTable = () => {
  const { t, i18n } = useTranslation();
  const { isSupported, speakVerb } = useSpeakVerb();
  const [query, setQuery] = useState('');
  const verbs = useMemo(() => searchVerbs(IRREGULAR_VERBS, query), [query]);

  return (
    <div className={styles.tableCard}>
      <InputText
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('searchVerb')}
        className={styles.searchInput}
      />
      {verbs.length === 0 ? (
        <div className={styles.empty}>{t('nothingFound')}</div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>V1</th>
                <th>V2</th>
                <th>V3</th>
                <th>{t('verbTranslation')}</th>
                {isSupported && <th aria-label={t('pronounce')} />}
              </tr>
            </thead>
            <tbody>
              {verbs.map((verb) => (
                <tr key={verb.base}>
                  <td className={styles.base}>{verb.base}</td>
                  <td>{verb.past}</td>
                  <td>{verb.participle}</td>
                  <td className={styles.translationCell}>
                    {getVerbTranslation(verb, i18n.language)}
                  </td>
                  {isSupported && (
                    <td className={styles.speakCell}>
                      <Button
                        icon="pi pi-volume-up"
                        text
                        rounded
                        size="small"
                        aria-label={t('pronounce')}
                        title={t('pronounce')}
                        onClick={() => speakVerb(verb)}
                      />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
