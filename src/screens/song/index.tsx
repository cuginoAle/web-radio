import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { ModalHeader } from '@/components/ModalHeader';
import { useSong } from '@/hooks/history/useSong';
import { SongDetails } from '@/screens/song/SongDetails';
import { styles } from '@/screens/song/styles';

type Props = {
  id: number;
};

/** GLOSSARY: Song history. One song, opened from the History tab. */
export function SongScreen({ id }: Props) {
  const song = useSong(id);

  return (
    <SafeAreaView style={styles.root}>
      <ModalHeader title="Song" />
      <ScrollView contentContainerStyle={styles.content}>
        {song === null ? <EmptyState title="This song is no longer in your history." /> : null}
        {song ? <SongDetails song={song} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
