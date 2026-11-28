import { View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { StationRowContainer } from '@/components/StationRowContainer';
import type { StationItem } from '@/db/queries/stations';

type Props = {
  stations: StationItem[];
};

// At most ten rows (GLOSSARY: Most played station): mapped inside the screen's ScrollView, no virtualization needed.
export function MostPlayed({ stations }: Props) {
  if (stations.length === 0) {
    return <EmptyState title="Nothing played yet" message="The stations you listen to most will appear here." />;
  }
  const loadUuids = async () => stations.map((s) => s.uuid);
  return (
    <View>
      {stations.map((station) => (
        <StationRowContainer key={station.uuid} station={station} loadUuids={loadUuids} />
      ))}
    </View>
  );
}
