import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { IRREGULAR_VERBS, type IrregularVerb } from '../../../../shared/constants/irregularVerbs';
import {
  DEFAULT_PRACTICE_SETTINGS,
  VERB_FORMS,
  VERB_FORM_LABEL_KEYS,
  VERB_SESSION_SIZES,
  answerVerbSession,
  createVerbSession,
  type PracticeSettings,
  type VerbForm,
  type VerbSession,
} from '../../../../shared/utils/irregularVerbsPractice';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SectionCard } from '../../components/SectionCard';
import { BodyText, MutedText, SectionTitle } from '../../components/Typography';
import { theme } from '../../shared/theme/theme';
import { Chip, ChipGroup } from './Chip';
import { loadPracticeSettings, savePracticeSettings } from './practiceSettings';
import { VerbQuestion } from './VerbQuestion';

export const VerbsPractice = () => {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<PracticeSettings>(DEFAULT_PRACTICE_SETTINGS);
  const [session, setSession] = useState<VerbSession | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    void loadPracticeSettings().then(setSettings);
  }, []);

  const toggleForm = (form: VerbForm) => {
    setSettings((prev) => ({
      ...prev,
      forms: prev.forms.includes(form)
        ? prev.forms.filter((f) => f !== form)
        : VERB_FORMS.filter((f) => f === form || prev.forms.includes(f)),
    }));
  };

  const start = (verbs: readonly IrregularVerb[], size: number) => {
    void savePracticeSettings(settings);
    setSession(createVerbSession(verbs, size));
    setRound((r) => r + 1);
  };

  if (!session) {
    return (
      <SectionCard>
        <SectionTitle>{t('verbFormsToPractice')}</SectionTitle>
        <ChipGroup>
          {VERB_FORMS.map((form) => (
            <Chip
              key={form}
              label={t(VERB_FORM_LABEL_KEYS[form])}
              active={settings.forms.includes(form)}
              onPress={() => toggleForm(form)}
            />
          ))}
        </ChipGroup>
        {settings.forms.length === 0 && (
          <Text style={styles.warning}>{t('selectAtLeastOneForm')}</Text>
        )}
        <SectionTitle>{t('verbsCount')}</SectionTitle>
        <ChipGroup>
          {VERB_SESSION_SIZES.map((size) => (
            <Chip
              key={size}
              label={size === 0 ? t('allVerbs', { count: IRREGULAR_VERBS.length }) : String(size)}
              active={settings.size === size}
              onPress={() => setSettings((prev) => ({ ...prev, size }))}
            />
          ))}
        </ChipGroup>
        <PrimaryButton
          label={t('startPractice')}
          disabled={settings.forms.length === 0}
          onPress={() => start(IRREGULAR_VERBS, settings.size)}
        />
      </SectionCard>
    );
  }

  const current = session.queue[0];

  if (!current) {
    return (
      <SectionCard>
        <SectionTitle>{t('verbsDone')}</SectionTitle>
        <BodyText>
          {t('verbsFirstTry', {
            count: session.total - session.mistakes.length,
            total: session.total,
          })}
        </BodyText>
        {session.mistakes.map((verb) => (
          <Text key={verb.base} style={styles.mistake}>
            {verb.base} — {verb.past} — {verb.participle}
          </Text>
        ))}
        {session.mistakes.length > 0 && (
          <PrimaryButton
            label={t('repeatMistakes', { count: session.mistakes.length })}
            onPress={() => start(session.mistakes, 0)}
          />
        )}
        <PrimaryButton
          label={t('newPractice')}
          variant="neutral"
          onPress={() => setSession(null)}
        />
      </SectionCard>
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
      <View style={styles.progress}>
        <Text style={styles.progressMain}>
          {t('progress', { current: session.correctCount, total: session.total })}
        </Text>
        <MutedText>{t('mistakesCount', { count: session.mistakes.length })}</MutedText>
        <Pressable onPress={() => setSession(null)} accessibilityRole="button">
          <Text style={styles.link}>{t('newPractice')}</Text>
        </Pressable>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  warning: {
    color: theme.colors.danger,
  },
  progress: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    gap: 4,
    alignItems: 'center',
  },
  progressMain: {
    color: theme.colors.primary,
    fontWeight: '800',
    fontSize: theme.fontSize.lg,
  },
  link: {
    color: theme.colors.primary,
    fontWeight: '600',
    paddingTop: 4,
  },
  mistake: {
    color: '#991b1b',
    fontWeight: '600',
  },
});
