import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import type { KeyboardEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type IrregularVerb } from '../../../shared/constants/irregularVerbs';
import {
  checkVerbAnswers,
  getVerbTranslation,
  isCheckPassed,
  type VerbAnswers,
  type VerbCheck,
  type VerbForm,
} from '../../../shared/utils/irregularVerbsPractice';
import styles from './VerbsPage.module.scss';
import { FORM_LABEL_KEYS } from './verbFormLabels';
import { useSpeakVerb } from './useSpeakVerb';

interface QuestionProps {
  verb: IrregularVerb;
  forms: VerbForm[];
  onAnswered: (correct: boolean) => void;
}

export const VerbQuestion = ({ verb, forms, onAnswered }: QuestionProps) => {
  const { t, i18n } = useTranslation();
  const { isSupported, speakVerb } = useSpeakVerb();
  const [answers, setAnswers] = useState<VerbAnswers>({});
  const [check, setCheck] = useState<VerbCheck | null>(null);
  const firstInputRef = useRef<HTMLInputElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  const showBase = !forms.includes('base');
  const passed = check ? isCheckPassed(check) : false;
  const canCheck = forms.some((f) => (answers[f] ?? '').trim());

  useEffect(() => {
    firstInputRef.current?.focus();
  }, []);

  // After checking, focus moves to Next, so the same Enter opens the next verb.
  useEffect(() => {
    if (check) {
      actionsRef.current?.querySelector('button')?.focus();
    }
  }, [check]);

  const handleCheck = () => {
    if (!canCheck) {
      return;
    }
    setCheck(checkVerbAnswers(verb, forms, answers));
  };

  const handleDontKnow = () => {
    setCheck(Object.fromEntries(forms.map((f) => [f, false])));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleCheck();
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.prompt}>
        <span className={styles.promptLabel}>{t('verbTranslation')}</span>
        <span className={styles.translation}>{getVerbTranslation(verb, i18n.language)}</span>
        {showBase && <span className={styles.givenForm}>{verb.base}</span>}
      </div>

      <div className={styles.fields}>
        {forms.map((form, index) => {
          const state = check ? (check[form] ? 'correct' : 'incorrect') : 'idle';
          return (
            <label key={form} className={styles.field}>
              <span className={styles.fieldLabel}>{t(FORM_LABEL_KEYS[form])}</span>
              <InputText
                ref={index === 0 ? firstInputRef : undefined}
                value={answers[form] ?? ''}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [form]: e.target.value }))}
                onKeyDown={handleKeyDown}
                disabled={Boolean(check)}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                className={`${styles.input} ${styles[state]}`}
              />
              {state === 'incorrect' && (
                <span className={styles.expected}>{t('correctAnswer', { value: verb[form] })}</span>
              )}
            </label>
          );
        })}
      </div>

      {check && (
        <div className={passed ? styles.resultOk : styles.resultBad}>
          {passed ? t('verbCorrect') : t('verbIncorrect')}
          {isSupported && (
            <Button
              icon="pi pi-volume-up"
              text
              rounded
              aria-label={t('pronounce')}
              title={t('pronounce')}
              onClick={() => speakVerb(verb)}
            />
          )}
        </div>
      )}

      <div className={styles.actions} ref={actionsRef}>
        {check ? (
          <Button
            label={t('nextVerb')}
            icon="pi pi-arrow-right"
            iconPos="right"
            onClick={() => onAnswered(passed)}
          />
        ) : (
          <>
            <Button
              label={t('checkSpelling')}
              icon="pi pi-check"
              onClick={handleCheck}
              disabled={!canCheck}
            />
            <Button label={t('dontKnow')} severity="secondary" outlined onClick={handleDontKnow} />
          </>
        )}
      </div>
    </div>
  );
};
