import { StyleSheet } from 'react-native';

import { colors, fonts, fontSizes, radius, spacing, TOUCH_TARGET } from '@/theme/tokens';

export const styles = StyleSheet.create({
  row: {
    minHeight: TOUCH_TARGET,
    justifyContent: 'center',
    gap: 2,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
  },
  text: { color: colors.text, fontFamily: fonts.medium, fontSize: fontSizes.body },
  station: { color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSizes.caption },
});
