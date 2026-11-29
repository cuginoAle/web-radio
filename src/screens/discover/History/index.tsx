import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { EmptyState } from '@/components/EmptyState';
import { MovingItem } from '@/components/MovingItem';
import { StationRowContainer } from '@/components/StationRowContainer';
import type { Song } from '@/db/queries/history';
import type { StationItem } from '@/db/queries/stations';
import { SongRow } from '@/screens/discover/History/SongRow';
import { styles } from '@/screens/discover/History/styles';

type Props = {
  stations: StationItem[];
  songs: Song[];
  isWide: boolean;
};

// GLOSSARY: Station history, Song history. Twenty rows each at most, so no virtualization.
export function History({ stations, songs, isWide }: Props) {
  if (stations.length === 0 && songs.length === 0) {
    return <EmptyState title="No history yet" message="Stations you play and the songs they announce will appear here." />;
  }
  const stationUuids = async () => stations.map((s) => s.uuid);
  // Landscape: Stations left, Songs right, each keeping its half even while empty.
  const half = isWide ? styles.half : undefined;
  return (
    // Mounted together with its rows, so they appear in place: only later changes slide and fade.
    <LayoutAnimationConfig skipEntering skipExiting>
      {/* collapsable: skipExiting is keyed on this view's native tag, which Fabric would flatten away. */}
      <View style={isWide ? styles.wide : styles.root} collapsable={false}>
        {isWide || stations.length > 0 ? (
          <MovingItem style={half}>
            {stations.length > 0 ? (
              <Text style={styles.section} accessibilityRole="header">
                Stations
              </Text>
            ) : null}
            <View style={styles.rows}>
              {stations.map((station) => (
                <MovingItem key={station.uuid}>
                  <StationRowContainer station={station} loadUuids={stationUuids} hideFavorite />
                </MovingItem>
              ))}
            </View>
          </MovingItem>
        ) : null}
        {isWide || songs.length > 0 ? (
          <MovingItem style={half}>
            {songs.length > 0 ? (
              <Text style={styles.section} accessibilityRole="header">
                Songs
              </Text>
            ) : null}
            <View style={styles.rows}>
              {songs.map((song) => (
                <MovingItem key={song.id}>
                  <SongRow
                    text={song.text}
                    station={song.station.name}
                    onPress={() => router.push({ pathname: '/song/[id]', params: { id: String(song.id) } })}
                  />
                </MovingItem>
              ))}
            </View>
          </MovingItem>
        ) : null}
      </View>
    </LayoutAnimationConfig>
  );
}
