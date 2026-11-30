import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    // Clears the size Image takes from the file (24×22 dp), so absoluteFill stretches it over the whole rail (as ImageBackground does).
    width: undefined,
    height: undefined,
    opacity: 0.85, // nearly full strength over the app background (user's choice)
    pointerEvents: 'none',
  },
});
