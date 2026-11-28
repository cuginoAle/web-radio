import { router } from 'expo-router';
import { View } from 'react-native';

import { IconButton } from '@/components/IconButton';
import { Logo } from '@/components/Logo';
import { styles } from '@/screens/discover/DiscoverHeader/styles';

export function DiscoverHeader() {
  return (
    <View style={styles.brandRow}>
      <Logo />
      <IconButton icon="information-circle-outline" label="About NoSpyFi" onPress={() => router.push('/catalog')} />
    </View>
  );
}
