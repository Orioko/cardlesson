import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { IRREGULAR_VERBS } from '../../../../shared/constants/irregularVerbs';
import { getVerbTranslation, searchVerbs } from '../../../../shared/utils/irregularVerbsPractice';
import { SectionCard } from '../../components/SectionCard';
import { MutedText } from '../../components/Typography';
import { theme } from '../../shared/theme/theme';
import { verbInput } from './verbInput';

export const VerbsTable = () => {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const verbs = useMemo(() => searchVerbs(IRREGULAR_VERBS, query), [query]);

  return (
    <SectionCard>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('searchVerb')}
        autoCapitalize="none"
        autoCorrect={false}
        style={verbInput.base}
      />
      {verbs.length === 0 ? (
        <MutedText>{t('nothingFound')}</MutedText>
      ) : (
        verbs.map((verb) => (
          <View key={verb.base} style={styles.row}>
            <Text style={styles.forms}>
              <Text style={styles.base}>{verb.base}</Text> · {verb.past} · {verb.participle}
            </Text>
            <Text style={styles.translation}>{getVerbTranslation(verb, i18n.language)}</Text>
          </View>
        ))
      )}
    </SectionCard>
  );
};

const styles = StyleSheet.create({
  row: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  forms: {
    color: theme.colors.textPrimary,
    fontSize: theme.fontSize.md,
  },
  base: {
    fontWeight: '700',
  },
  translation: {
    color: theme.colors.textSecondary,
    fontSize: theme.fontSize.sm,
  },
});
