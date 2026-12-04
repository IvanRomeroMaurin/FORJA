import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { UI_COLORS } from './tokens';

interface ListRowProps {
  title: string;
  subtitle?: string;
  rightText?: string;
  rightSlot?: ReactNode;
  leftSlot?: ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
}

/**
 * Fila en tarjeta con aire alrededor.
 */
export function ListRow({
  title,
  subtitle,
  rightText,
  rightSlot,
  leftSlot,
  onPress,
  showChevron = false,
}: ListRowProps) {
  const content = (
    <View className="mx-4 mb-2 min-h-[60px] flex-row items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3">
      {leftSlot}
      <View className="flex-1 gap-0.5">
        <Text numberOfLines={1} className="text-[15px] font-medium text-ink">
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} className="text-[13px] text-ink-muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View className="flex-row items-center gap-2">
        {rightText ? (
          <Text
            style={{ fontVariant: ['tabular-nums'] }}
            className="text-[14px] font-semibold text-ink"
          >
            {rightText}
          </Text>
        ) : null}
        {rightSlot}
        {showChevron ? (
          <ChevronRight size={18} color={UI_COLORS.inkSubtle} strokeWidth={1.75} />
        ) : null}
      </View>
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable onPress={onPress} className="active:opacity-70" accessibilityRole="button">
      {content}
    </Pressable>
  );
}
