import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

// Reanimated skips these when Android's "Remove animations" is on (ReduceMotion.System is its default).
const DURATION = 1000;
const layout = LinearTransition.duration(DURATION);
const entering = FadeIn.duration(DURATION);
const exiting = FadeOut.duration(DURATION);

/** A list item that slides to its new place when the list changes order, and fades in or out when it arrives or leaves. */
export function MovingItem({ children, style }: Props) {
  return (
    <Animated.View layout={layout} entering={entering} exiting={exiting} style={style}>
      {children}
    </Animated.View>
  );
}
