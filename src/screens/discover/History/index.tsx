import { Text, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { StationRowContainer } from '@/components/StationRowContainer';
import type { Song } from '@/db/queries/history';
import type { StationItem } from '@/db/queries/stations';
import { styles } from '@/screens/discover/History/styles';

type Props = {
  stations: StationItem[];
  songs: Song[];
};

// GLOSSARY: Station history, Song history. Twenty rows each at most, so no virtualization.
export function History({ stations, songs }: Props) {
  if (stations.length === 0 && songs.length === 0) {
    return <EmptyState title="No history yet" message="Stations you play and the songs they announce will appear here." />;
  }
  const stationUuids = async () => stations.map((s) => s.uuid);
  // Previous / next among the songs' stations, each once, in the order they appear.
  const songUuids = async () => [...new Set(songs.map((song) => song.station.uuid))];
  return (
    <View style={styles.root}>
      {stations.length > 0 ? (
        <View>
          <Text style={styles.section} accessibilityRole="header">
            Stations
          </Text>
          {stations.map((station) => (
            <StationRowContainer key={station.uuid} station={station} loadUuids={stationUuids} />
          ))}
        </View>
      ) : null}
      {songs.length > 0 ? (
        <View>
          <Text style={styles.section} accessibilityRole="header">
            Songs
          </Text>
          {songs.map((song) => (
            <StationRowContainer key={song.id} station={song.station} title={song.text} loadUuids={songUuids} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
