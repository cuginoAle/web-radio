import { Image } from 'react-native';

import { styles } from '@/screens/shell/NavBar/RailBackground/styles';

/** The carbon-fibre texture behind the rail, tiled pixel for pixel (expo-image has no repeat mode). */
export function RailBackground() {
  return <Image source={require('@/assets/images/carbon_fibre.png')} resizeMode="repeat" style={styles.root} />;
}
