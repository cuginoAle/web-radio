import { StyleSheet } from 'react-native';

import { colors, fonts, fontSizes, radius, spacing, TOUCH_TARGET } from '@/theme/tokens';

export const styles = StyleSheet.create({
  root: { gap: spacing.xl },
  texts: { gap: spacing.sm },
  text: { color: colors.text, fontFamily: fonts.title, fontSize: fontSizes.title },
  time: { color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSizes.body },
  station: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stationName: { flex: 1, color: colors.text, fontFamily: fonts.medium, fontSize: fontSizes.body },
  button: {
    minHeight: TOUCH_TARGET,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  label: { color: colors.onAccent, fontFamily: fonts.semibold, fontSize: fontSizes.body },
});
