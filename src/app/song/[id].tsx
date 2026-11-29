import { useLocalSearchParams } from 'expo-router';

import { SongScreen } from '@/screens/song';

export default function SongRoute() {
  const { id } = useLocalSearchParams<'/song/[id]'>();
  return <SongScreen id={Number(id)} />;
}
