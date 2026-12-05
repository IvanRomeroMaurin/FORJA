import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus } from 'lucide-react-native';
import { UI_COLORS } from './tokens';

export interface TabBarItem {
  key: string;
  label: string;
  focused: boolean;
  icon: (color: string) => ReactNode;
  onPress: () => void;
}

interface TabBarProps {
  left: readonly TabBarItem[];
  right: readonly TabBarItem[];
  onCenterPress: () => void;
}

function Tab({ item }: { item: TabBarItem }) {
  const color = item.focused ? UI_COLORS.accent : UI_COLORS.inkMuted;
  return (
    <Pressable
      onPress={item.onPress}
      className="flex-1 items-center justify-center gap-1 py-2"
      accessibilityRole="tab"
      accessibilityState={{ selected: item.focused }}
      accessibilityLabel={item.label}
    >
      {item.icon(color)}
      <Text style={{ color }} className="text-[11px] font-semibold">
        {item.label}
      </Text>
    </Pressable>
  );
}

/** Barra inferior con dos tabs a cada lado y un botón central de acción rápida. */
export function TabBar({ left, right, onCenterPress }: TabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
      className="flex-row items-center border-t border-line bg-surface px-2 pt-1"
    >
      {left.map((item) => (
        <Tab key={item.key} item={item} />
      ))}
      <View className="w-20 items-center">
        <Pressable
          onPress={onCenterPress}
          className="h-14 w-14 items-center justify-center rounded-full bg-accent active:opacity-85"
          style={{ marginTop: -22 }}
          accessibilityRole="button"
          accessibilityLabel="Empezar actividad"
        >
          <Plus size={28} color={UI_COLORS.accentInk} strokeWidth={2.5} />
        </Pressable>
      </View>
      {right.map((item) => (
        <Tab key={item.key} item={item} />
      ))}
    </View>
  );
}
