import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { IrregularVerb } from '../../../../shared/constants/irregularVerbs';
import {
  VERB_FORM_LABEL_KEYS,
  checkVerbAnswers,
  getVerbTranslation,
  isCheckPassed,
  type VerbAnswers,
  type VerbCheck,
  type VerbForm,
} from '../../../../shared/utils/irregularVerbsPractice';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SectionCard } from '../../components/SectionCard';
import { theme } from '../../shared/theme/theme';
import { verbInput } from './verbInput';

interface VerbQuestionProps {
  verb: IrregularVerb;
  forms: VerbForm[];
  onAnswered: (correct: boolean) => void;
}

export const VerbQuestion = ({ verb, forms, onAnswered }: VerbQuestionProps) => {
  const { t, i18n } = useTranslation();
  const [answers, setAnswers] = useState<VerbAnswers>({});
  const [check, setCheck] = useState<VerbCheck | null>(null);
  const inputRefs = useRef<Array<TextInput | null>>([]);

  const passed = check ? isCheckPassed(check) : false;
  const canCheck = forms.some((f) => (answers[f] ?? '').trim());

  const handleCheck = () => {
    if (canCheck) {
      setCheck(checkVerbAnswers(verb, forms, answers));
    }
  };

  return (
    <SectionCard>
      <View style={styles.prompt}>
        <Text style={styles.promptLabel}>{t('verbTranslation')}</Text>
        <Text style={styles.translation}>{getVerbTranslation(verb, i18n.language)}</Text>
        {!forms.includes('base') && <Text style={styles.givenForm}>{verb.base}</Text>}
      </View>

      {forms.map((form, index) => {
        const state = check ? (check[form] ? 'correct' : 'incorrect') : 'idle';
        const isLast = index === forms.length - 1;
        return (
          <View key={form} style={styles.field}>
            <Text style={styles.fieldLabel}>{t(VERB_FORM_LABEL_KEYS[form])}</Text>
            <TextInput
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              value={answers[form] ?? ''}
              onChangeText={(value) => setAnswers((prev) => ({ ...prev, [form]: value }))}
              editable={!check}
              autoFocus={index === 0}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType={isLast ? 'done' : 'next'}
              blurOnSubmit={isLast}
              onSubmitEditing={() => {
                if (isLast) {
                  handleCheck();
                } else {
                  inputRefs.current[index + 1]?.focus();
                }
              }}
              style={[
                verbInput.base,
                state === 'correct' && styles.inputCorrect,
                state === 'incorrect' && styles.inputIncorrect,
              ]}
            />
            {state === 'incorrect' && (
              <Text style={styles.expected}>{t('correctAnswer', { value: verb[form] })}</Text>
            )}
          </View>
        );
      })}

      {check && (
        <Text style={passed ? styles.resultOk : styles.resultBad}>
          {passed ? t('verbCorrect') : t('verbIncorrect')}
        </Text>
      )}

      {check ? (
        <PrimaryButton label={t('nextVerb')} onPress={() => onAnswered(passed)} />
      ) : (
        <View style={styles.row}>
          <View style={styles.flex}>
            <PrimaryButton label={t('check')} onPress={handleCheck} disabled={!canCheck} />
          </View>
          <View style={styles.flex}>
            <PrimaryButton
              label={t('dontKnow')}
              variant="neutral"
              onPress={() => setCheck(Object.fromEntries(forms.map((f) => [f, false])))}
            />
          </View>
        </View>
      )}
    </SectionCard>
  );
};

const styles = StyleSheet.create({
  prompt: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.primary,
  },
  promptLabel: {
    color: theme.colors.textOnPrimary,
    opacity: 0.8,
    fontSize: 12,
    textTransform: 'uppercase',
  },
  translation: {
    color: theme.colors.textOnPrimary,
    fontSize: theme.fontSize.xl,
    fontWeight: '800',
    textAlign: 'center',
  },
  givenForm: {
    color: theme.colors.textOnPrimary,
    fontSize: theme.fontSize.lg,
    fontWeight: '600',
  },
  field: {
    gap: 4,
  },
  fieldLabel: {
    color: theme.colors.textPrimary,
    fontWeight: '700',
  },
  inputCorrect: {
    borderColor: theme.colors.success,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  inputIncorrect: {
    borderColor: theme.colors.danger,
    backgroundColor: 'rgba(239, 68, 68, 0.06)',
  },
  expected: {
    color: '#059669',
    fontWeight: '700',
  },
  resultOk: {
    color: '#047857',
    fontWeight: '700',
  },
  resultBad: {
    color: '#b91c1c',
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  flex: {
    flex: 1,
  },
});
