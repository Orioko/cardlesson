import {
  Animated,
  ScrollView,
  StyleSheet,
  TextInput,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Lang } from '../../../../shared/types/lang';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SectionCard } from '../../components/SectionCard';
import { theme } from '../../shared/theme/theme';
import { hasEnoughLanguages, type WordFormValues } from './dictionaryWords';

const PLACEHOLDER_KEYS: Record<Lang, string> = {
  ru: 'russianWord',
  en: 'englishWord',
  ko: 'koreanWord',
};

interface WordFormProps {
  langs: Lang[];
  values: WordFormValues;
  isEditing: boolean;
  animatedStyle: Animated.WithAnimatedValue<StyleProp<ViewStyle>>;
  onChange: (lang: Lang, value: string) => void;
  onSave: () => void;
  onCancelEdit: () => void;
}

export const WordForm = ({
  langs,
  values,
  isEditing,
  animatedStyle,
  onChange,
  onSave,
  onCancelEdit,
}: WordFormProps) => {
  const { t } = useTranslation();

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Animated.View style={animatedStyle}>
        <SectionCard>
          {langs.map((lang) => (
            <TextInput
              key={lang}
              value={values[lang]}
              onChangeText={(value) => onChange(lang, value)}
              placeholder={t(PLACEHOLDER_KEYS[lang])}
              style={styles.field}
              autoCapitalize="none"
            />
          ))}
          <PrimaryButton
            label={isEditing ? t('update') : t('save')}
            onPress={onSave}
            disabled={!hasEnoughLanguages(values, langs)}
          />
          {isEditing && (
            <PrimaryButton label={t('cancelEdit')} onPress={onCancelEdit} variant="neutral" />
          )}
        </SectionCard>
      </Animated.View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: theme.spacing.xl,
  },
  field: {
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    color: theme.colors.textPrimary,
    backgroundColor: theme.colors.surface,
  },
});
