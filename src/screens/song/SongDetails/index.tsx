import { Pressable, Text, View } from 'react-native';

import { StationArtwork } from '@/components/StationArtwork';
import { listSongStationUuids, type Song } from '@/db/queries/history';
import { formatDateTime } from '@/helpers/format/formatDateTime';
import { useStationRow } from '@/hooks/player/useStationRow';
import { styles } from '@/screens/song/SongDetails/styles';
import { getRuntime } from '@/services/runtime';

type Props = {
  song: Song;
};

const ARTWORK_SIZE = 64;

// Previous / next run over the songs' stations, as they did from the History list.
const loadUuids = () => listSongStationUuids(getRuntime().db);

export function SongDetails({ song }: Props) {
  const { isActive, onPlay } = useStationRow(song.station, loadUuids);

  return (
    <View style={styles.root}>
      <View style={styles.texts}>
        <Text style={styles.text}>{song.text}</Text>
        <Text style={styles.time}>{song.at ? formatDateTime(song.at) : 'Time not recorded'}</Text>
      </View>
      <View style={styles.station}>
        <StationArtwork favicon={song.station.favicon} size={ARTWORK_SIZE} />
        <Text style={styles.stationName}>{song.station.name}</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={onPlay} style={styles.button}>
        <Text style={styles.label}>{`${isActive ? 'Pause' : 'Play'} ${song.station.name}`}</Text>
      </Pressable>
    </View>
  );
}
