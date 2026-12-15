import { Button } from 'primereact/button';
import { Checkbox } from 'primereact/checkbox';
import { SelectButton } from 'primereact/selectbutton';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IRREGULAR_VERBS, type IrregularVerb } from '../../../shared/constants/irregularVerbs';
import {
  VERB_FORMS,
  VERB_SESSION_SIZES,
  answerVerbSession,
  createVerbSession,
  type VerbForm,
  type VerbSession,
} from '../../../shared/utils/irregularVerbsPractice';
import GradientButton from '../../components/GradientButton';
import styles from './VerbsPage.module.scss';
import { FORM_LABEL_KEYS } from './verbFormLabels';
import { loadSettings, saveSettings, type PracticeSettings } from './practiceSettings';
import { VerbQuestion } from './VerbQuestion';

export const VerbsPractice = () => {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<PracticeSettings>(loadSettings);
  const [session, setSession] = useState<VerbSession | null>(null);
  const [round, setRound] = useState(0); // question key: a new verb gets fresh inputs

  const toggleForm = (form: VerbForm) => {
    setSettings((prev) => {
      const forms = prev.forms.includes(form)
        ? prev.forms.filter((f) => f !== form)
        : VERB_FORMS.filter((f) => f === form || prev.forms.includes(f));
      return { ...prev, forms };
    });
  };

  const start = (verbs: readonly IrregularVerb[], size: number) => {
    saveSettings(settings);
    setSession(createVerbSession(verbs, size));
    setRound((r) => r + 1);
  };

  if (!session) {
    const sizeOptions = VERB_SESSION_SIZES.map((size) => ({
      label: size === 0 ? t('allVerbs', { count: IRREGULAR_VERBS.length }) : String(size),
      value: size,
    }));
    return (
      <div className={styles.card}>
        <div className={styles.section}>
          <div className={styles.sectionTitle}>{t('verbFormsToPractice')}</div>
          {VERB_FORMS.map((form) => (
            <label key={form} className={styles.checkboxRow}>
              <Checkbox checked={settings.forms.includes(form)} onChange={() => toggleForm(form)} />
              <span>{t(FORM_LABEL_KEYS[form])}</span>
            </label>
          ))}
          {settings.forms.length === 0 && (
            <span className={styles.warning}>{t('selectAtLeastOneForm')}</span>
          )}
        </div>
        <div className={styles.section}>
          <div className={styles.sectionTitle}>{t('verbsCount')}</div>
          <SelectButton
            value={settings.size}
            options={sizeOptions}
            onChange={(e) => {
              if (e.value !== null && e.value !== undefined) {
                setSettings((prev) => ({ ...prev, size: e.value as number }));
              }
            }}
            allowEmpty={false}
          />
        </div>
        <GradientButton
          icon="pi pi-play"
          label={t('startPractice')}
          onClick={() => {
            if (settings.forms.length > 0) {
              start(IRREGULAR_VERBS, settings.size);
            }
          }}
          className={styles.startButton}
        />
      </div>
    );
  }

  const current = session.queue[0];

  if (!current) {
    const firstTry = session.total - session.mistakes.length;
    return (
      <div className={styles.card}>
        <div className={styles.doneTitle}>{t('verbsDone')}</div>
        <div className={styles.doneStats}>
          {t('verbsFirstTry', { count: firstTry, total: session.total })}
        </div>
        {session.mistakes.length > 0 && (
          <div className={styles.mistakesList}>
            {session.mistakes.map((verb) => (
              <span key={verb.base} className={styles.mistakeChip}>
                {verb.base} — {verb.past} — {verb.participle}
              </span>
            ))}
          </div>
        )}
        <div className={styles.actions}>
          {session.mistakes.length > 0 && (
            <GradientButton
              icon="pi pi-replay"
              label={t('repeatMistakes', { count: session.mistakes.length })}
              onClick={() => start(session.mistakes, 0)}
            />
          )}
          <Button
            label={t('newPractice')}
            severity="secondary"
            outlined
            onClick={() => setSession(null)}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <VerbQuestion
        key={round}
        verb={current}
        forms={settings.forms}
        onAnswered={(correct) => {
          setSession((prev) => (prev ? answerVerbSession(prev, correct) : prev));
          setRound((r) => r + 1);
        }}
      />
      <div className={styles.progress}>
        <span className={styles.progressMain}>
          {t('progress', { current: session.correctCount, total: session.total })}
        </span>
        <span className={styles.progressSecondary}>
          {t('mistakesCount', { count: session.mistakes.length })}
        </span>
        <Button label={t('newPractice')} text size="small" onClick={() => setSession(null)} />
      </div>
    </>
  );
};
