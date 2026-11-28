import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type TabIconKind = 'chart' | 'clock';

type Props = {
  kind: TabIconKind;
  color: string;
  size?: number;
};

export function TabIcon({ kind, color, size = 20 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" testID={`tab-icon-${kind}`}>
      {kind === 'chart' ? (
        <>
          <Rect x={3} y={13} width={4.5} height={8} rx={1} fill={color} />
          <Rect x={9.75} y={8} width={4.5} height={13} rx={1} fill={color} />
          <Rect x={16.5} y={3} width={4.5} height={18} rx={1} fill={color} />
        </>
      ) : (
        <>
          <Circle cx={12} cy={12} r={9} fill="none" stroke={color} strokeWidth={2} />
          <Path d="M12 7 V12 L15.5 14.5" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </Svg>
  );
}
