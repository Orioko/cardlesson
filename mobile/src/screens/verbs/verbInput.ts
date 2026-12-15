import { StyleSheet } from 'react-native';
import { theme } from '../../shared/theme/theme';

export const verbInput = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    color: theme.colors.textPrimary,
    backgroundColor: theme.colors.background,
    fontSize: theme.fontSize.md,
  },
});
