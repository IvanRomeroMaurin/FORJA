import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { UI_COLORS } from './tokens';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightAction?: ReactNode;
}

/** Encabezado compacto: título centrado sobre superficie con línea fina; atrás a la izquierda y acción a la derecha. */
export function ScreenHeader({ title, subtitle, onBack, rightAction }: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{ paddingTop: Math.max(insets.top, 12) }}
      className="border-b border-line bg-surface px-3 pb-2"
    >
      <View className="min-h-[48px] flex-row items-center">
        <View className="min-w-[72px] items-start">
          {onBack ? (
            <Pressable
              onPress={onBack}
              className="min-h-[44px] min-w-[44px] items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel="Volver"
            >
              <ChevronLeft size={26} color={UI_COLORS.ink} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>
        <View className="flex-1 items-center">
          <Text numberOfLines={1} className="text-[18px] font-bold text-ink">
            {title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} className="text-[12px] text-ink-muted">
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View className="min-w-[72px] items-end justify-center">{rightAction ?? null}</View>
      </View>
    </View>
  );
}
