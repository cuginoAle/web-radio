import { View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { EmptyState } from '@/components/EmptyState';
import { MovingItem } from '@/components/MovingItem';
import { StationRowContainer } from '@/components/StationRowContainer';
import type { StationItem } from '@/db/queries/stations';
import { useMeasuredWidth } from '@/hooks/layout/useMeasuredWidth';
import { COLUMN_GAP, styles } from '@/screens/discover/MostPlayed/styles';

type Props = {
  stations: StationItem[];
  isWide: boolean;
};

// At most ten rows (GLOSSARY: Most played station): mapped inside the screen's ScrollView, no virtualization needed.
export function MostPlayed({ stations, isWide }: Props) {
  const { width, onLayout } = useMeasuredWidth();
  if (stations.length === 0) {
    return <EmptyState title="Nothing played yet" message="The stations you listen to most will appear here." />;
  }
  const loadUuids = async () => stations.map((s) => s.uuid);
  // Landscape: two pixel-wide columns in one wrapping row, so a card can slide to any cell (a % basis goes stale on rotation).
  const cell = isWide ? { width: Math.floor((width - COLUMN_GAP) / 2) } : undefined;
  return (
    <View onLayout={onLayout}>
      {isWide && width === 0 ? null : (
        // Mounted together with its rows, so they appear in place: only later changes slide and fade.
        <LayoutAnimationConfig skipEntering skipExiting>
          {/* collapsable: skipExiting is keyed on this view's native tag, which Fabric would flatten away. */}
          <View style={isWide ? styles.grid : styles.list} collapsable={false}>
            {stations.map((station) => (
              <MovingItem key={station.uuid} style={cell}>
                <StationRowContainer station={station} loadUuids={loadUuids} hideFavorite />
              </MovingItem>
            ))}
          </View>
        </LayoutAnimationConfig>
      )}
    </View>
  );
}
