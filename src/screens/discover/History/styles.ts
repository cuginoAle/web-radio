import { StyleSheet } from 'react-native';

import { colors, fonts, fontSizes, spacing } from '@/theme/tokens';

export const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  wide: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  half: { flex: 1 },
  rows: { gap: spacing.sm },
  section: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: fontSizes.subtitle,
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.xs,
  },
});
