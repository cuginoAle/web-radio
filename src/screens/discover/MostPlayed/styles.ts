import { StyleSheet } from 'react-native';

import { spacing } from '@/theme/tokens';

export const COLUMN_GAP = spacing.sm;

export const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: COLUMN_GAP },
});
