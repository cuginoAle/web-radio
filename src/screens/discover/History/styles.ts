import { StyleSheet } from 'react-native';

import { colors, fonts, fontSizes, spacing } from '@/theme/tokens';

export const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  section: {
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: fontSizes.subtitle,
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.xs,
  },
});
