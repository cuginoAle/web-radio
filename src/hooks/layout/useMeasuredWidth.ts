import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

/** The width a view was laid out at: 0 until its first layout. */
export function useMeasuredWidth() {
  const [width, setWidth] = useState(0);
  return { width, onLayout: (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width) };
}
