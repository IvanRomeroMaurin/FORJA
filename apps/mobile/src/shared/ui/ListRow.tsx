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
 * Fila a ancho completo con divisor fino; varias seguidas forman una lista limpia.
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
    <View className="min-h-[64px] flex-row items-center justify-between gap-3 border-b border-line bg-surface px-5 py-3">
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
    <Pressable onPress={onPress} className="active:bg-surface-pressed" accessibilityRole="button">
      {content}
    </Pressable>
  );
}
