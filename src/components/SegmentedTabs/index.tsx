import { Pressable, Text, View } from 'react-native';

import { styles } from '@/components/SegmentedTabs/styles';
import { TabIcon, type TabIconKind } from '@/components/TabIcon';
import { colors } from '@/theme/tokens';

type Tab<K extends string> = { key: K; label: string; icon: TabIconKind };

type Props<K extends string> = {
  tabs: Tab<K>[];
  selected: K;
  onSelect: (key: K) => void;
};

export function SegmentedTabs<K extends string>({ tabs, selected, onSelect }: Props<K>) {
  return (
    <View accessibilityRole="tablist" style={styles.root}>
      {tabs.map(({ key, label, icon }) => {
        const active = key === selected;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(key)}
            style={styles.tab}
          >
            <View style={[styles.pill, active && styles.active]}>
              <TabIcon kind={icon} color={active ? colors.onAccent : colors.text} />
              <Text style={[styles.label, active && styles.activeLabel]} numberOfLines={1}>
                {label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
