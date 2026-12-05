import { Pressable, Text, View } from 'react-native';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function SectionHeader({ title, actionLabel, onAction }: SectionHeaderProps) {
  return (
    <View className="flex-row items-center justify-between px-5 pt-7 pb-2.5">
      <Text className="text-[18px] font-bold text-ink">{title}</Text>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          className="min-h-[36px] justify-center"
          accessibilityRole="button"
        >
          <Text className="text-[14px] font-semibold text-accent">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
