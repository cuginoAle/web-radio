import { StyleSheet } from 'react-native';

import { colors, spacing } from '@/theme/tokens';

export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, maxWidth: 560 },
});
