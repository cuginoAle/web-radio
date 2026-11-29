import { StyleSheet } from 'react-native';

import { colors, fonts, fontSizes, radius, spacing } from '@/theme/tokens';

export const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  // The full 48 dp row stays tappable; only the drawn pill is shorter.
  tab: { flex: 1, justifyContent: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    height: 30, // a third less space around the label than the old 48 dp pill
    borderRadius: radius.pill,
    // Painted even when idle: Android drops the radius when the background only arrives later.
    backgroundColor: colors.surface,
  },
  active: { backgroundColor: colors.accent },
  label: {
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: fontSizes.body,
  },
  activeLabel: { color: colors.onAccent },
});
