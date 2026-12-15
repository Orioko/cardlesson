import { useState } from 'react';
import { MaterialIcons } from '@expo/vector-icons';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SectionCard } from '../../components/SectionCard';
import { BodyText } from '../../components/Typography';
import { theme } from '../../shared/theme/theme';

interface DictionaryStatsProps {
  total: number;
  addedToday: number;
  isSearchVisible: boolean;
  onToggleSearch: () => void;
}

export const DictionaryStats = ({
  total,
  addedToday,
  isSearchVisible,
  onToggleSearch,
}: DictionaryStatsProps) => {
  const { t } = useTranslation();
  const [searchButtonScale] = useState(() => new Animated.Value(1));

  const handleSearchPress = () => {
    Animated.sequence([
      Animated.timing(searchButtonScale, { toValue: 0.9, duration: 80, useNativeDriver: true }),
      Animated.timing(searchButtonScale, { toValue: 1, duration: 120, useNativeDriver: true }),
    ]).start();
    onToggleSearch();
  };

  return (
    <SectionCard>
      <View style={styles.row}>
        <View style={styles.chip}>
          <BodyText>{t('totalWords', { count: total })}</BodyText>
        </View>
        <View style={styles.chip}>
          <BodyText>{t('wordsAddedToday', { count: addedToday })}</BodyText>
        </View>
        <Animated.View style={{ transform: [{ scale: searchButtonScale }] }}>
          <Pressable
            onPress={handleSearchPress}
            style={[styles.searchButton, isSearchVisible && styles.searchButtonActive]}
            accessibilityRole="button"
            accessibilityLabel={isSearchVisible ? t('closeSearch') : t('openSearch')}
          >
            <MaterialIcons
              name="search"
              size={20}
              color={isSearchVisible ? theme.colors.textOnPrimary : theme.colors.textPrimary}
            />
          </Pressable>
        </Animated.View>
      </View>
    </SectionCard>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chip: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
  },
  searchButton: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  searchButtonActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
});
