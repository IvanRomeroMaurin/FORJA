import { Text, View } from 'react-native';
import { UI_COLORS } from './tokens';

export interface StatStripItem {
  label: string;
  value: string;
  unit?: string;
  /** Color del número, para asociar la métrica a su tipo de actividad. */
  color?: string;
}

interface StatStripProps {
  items: readonly StatStripItem[];
}

/** Fila de métricas: una tarjeta por dato, número grande y etiqueta chica arriba. */
export function StatStrip({ items }: StatStripProps) {
  return (
    <View className="flex-row gap-2 px-4 py-1.5">
      {items.map((item) => (
        <View key={item.label} className="flex-1 rounded-2xl bg-surface px-3.5 py-3">
          <Text numberOfLines={1} className="text-[12px] text-ink-muted">
            {item.label}
          </Text>
          <View className="mt-1 flex-row items-baseline gap-1">
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.65}
              // En RN New Arch pasar `color: undefined` en inline style pisa `text-ink` a negro.
              style={{ fontVariant: ['tabular-nums'], color: item.color ?? UI_COLORS.ink }}
              className="flex-shrink text-[24px] font-bold"
            >
              {item.value}
            </Text>
            {item.unit ? (
              <Text numberOfLines={1} className="text-[12px] text-ink-muted">
                {item.unit}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}
