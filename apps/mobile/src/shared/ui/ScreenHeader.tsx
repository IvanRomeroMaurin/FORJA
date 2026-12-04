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

/**
 * Encabezado fijo superior de página con SafeArea y separador inferior de 1 px.
 * Sin íconos decorativos junto al título ni cajas de fondo.
 */
export function ScreenHeader({ title, subtitle, onBack, rightAction }: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{ paddingTop: Math.max(insets.top, 12) + 8 }}
      className="border-b border-line bg-canvas px-4 pb-3"
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row items-center gap-1">
          {onBack ? (
            <Pressable
              onPress={onBack}
              className="-ml-2 min-h-[44px] min-w-[44px] items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel="Volver"
            >
              <ChevronLeft size={22} color={UI_COLORS.ink} strokeWidth={1.75} />
            </Pressable>
          ) : null}
          <View className="flex-1">
            <Text numberOfLines={1} className="text-[22px] font-bold tracking-tight text-ink">
              {title}
            </Text>
            {subtitle ? (
              <Text numberOfLines={1} className="mt-0.5 text-[13px] text-ink-muted">
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        {rightAction ? <View className="items-end justify-center">{rightAction}</View> : null}
      </View>
    </View>
  );
}
