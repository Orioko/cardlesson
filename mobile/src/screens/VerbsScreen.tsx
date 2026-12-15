import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppScreen } from '../components/AppScreen';
import { theme } from '../shared/theme/theme';
import { Chip, ChipGroup } from './verbs/Chip';
import { VerbsPractice } from './verbs/VerbsPractice';
import { VerbsTable } from './verbs/VerbsTable';

type Tab = 'practice' | 'table';

export const VerbsScreen = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('practice');

  return (
    <AppScreen currentScreen="Verbs">
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <ChipGroup>
          <Chip
            label={t('verbsPractice')}
            active={tab === 'practice'}
            onPress={() => setTab('practice')}
          />
          <Chip label={t('verbsTable')} active={tab === 'table'} onPress={() => setTab('table')} />
        </ChipGroup>
        {/* Both tabs stay mounted, so a look at the table does not reset the practice. */}
        <View style={tab === 'practice' ? styles.tabPanel : styles.hidden}>
          <VerbsPractice />
        </View>
        <View style={tab === 'table' ? styles.tabPanel : styles.hidden}>
          <VerbsTable />
        </View>
      </ScrollView>
    </AppScreen>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  tabPanel: {
    gap: theme.spacing.lg,
  },
  hidden: {
    display: 'none',
  },
});
