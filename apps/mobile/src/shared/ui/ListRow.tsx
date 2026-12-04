import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { UI_COLORS } from './tokens';

interface ListRowProps {
  title: string;
  subtitle?: string;
  rightText?: string;
  rightSlot?: ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
}

/**
 * Fila densa de borde a borde con separador inferior de 1 px (sin cards ni sombras).
 */
export function ListRow({
  title,
  subtitle,
  rightText,
  rightSlot,
  onPress,
  showChevron = false,
}: ListRowProps) {
  const content = (
    <View className="min-h-[56px] flex-row items-center justify-between gap-3 border-b border-line px-4 py-3">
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
