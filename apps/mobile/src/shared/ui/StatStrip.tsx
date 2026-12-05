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

/** Métricas en una sola tarjeta limpia: etiqueta chica, número grande, divisores finos. */
export function StatStrip({ items }: StatStripProps) {
  return (
    <View className="mx-4 my-1.5 flex-row rounded-2xl bg-surface py-4">
      {items.map((item, index) => (
        <View
          key={item.label}
          className={`flex-1 items-center px-2 ${index > 0 ? 'border-l border-line' : ''}`}
        >
          <Text numberOfLines={1} className="text-[12px] font-medium text-ink-muted">
            {item.label}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            // En RN New Arch pasar `color: undefined` en inline style pisa `text-ink` a negro.
            style={{
              fontVariant: ['tabular-nums'],
              letterSpacing: -0.5,
              color: item.color ?? UI_COLORS.ink,
            }}
            className="mt-1 text-[28px] font-bold"
          >
            {item.value}
          </Text>
          {item.unit ? (
            <Text numberOfLines={1} className="text-[11px] font-medium text-ink-subtle">
              {item.unit}
            </Text>
          ) : (
            <Text className="text-[11px]"> </Text>
          )}
        </View>
      ))}
    </View>
  );
}
