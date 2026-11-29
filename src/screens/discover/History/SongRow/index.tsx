import { Pressable, Text } from 'react-native';

import { styles } from '@/screens/discover/History/SongRow/styles';

type Props = {
  text: string;
  station: string;
  onPress: () => void;
};

/** A song of the song history: what was announced, on which station. No artwork or playing sign: it is past, not on air. */
export function SongRow({ text, station, onPress }: Props) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${text}, ${station}`} onPress={onPress} style={styles.row}>
      <Text style={styles.text} numberOfLines={1}>
        {text}
      </Text>
      <Text style={styles.station} numberOfLines={1}>
        {station}
      </Text>
    </Pressable>
  );
}
