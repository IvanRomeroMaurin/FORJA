import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BottomSheet } from './BottomSheet';

export interface ActionSheetItem {
  key: string;
  title: string;
  subtitle: string;
  icon: ReactNode;
  onPress: () => void;
}

interface ActionSheetProps {
  visible: boolean;
  title: string;
  items: readonly ActionSheetItem[];
  onClose: () => void;
}

export function ActionSheet({ visible, title, items, onClose }: ActionSheetProps) {
  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      <View className="gap-2 pb-2">
        {items.map((item) => (
          <Pressable
            key={item.key}
            onPress={() => {
              onClose();
              item.onPress();
            }}
            className="flex-row items-center gap-4 rounded-2xl bg-surface-pressed px-4 py-4 active:opacity-70"
            accessibilityRole="button"
          >
            <View className="h-11 w-11 items-center justify-center rounded-full bg-canvas">
              {item.icon}
            </View>
            <View className="flex-1">
              <Text className="text-[16px] font-bold text-ink">{item.title}</Text>
              <Text className="mt-0.5 text-[13px] text-ink-muted">{item.subtitle}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </BottomSheet>
  );
}
