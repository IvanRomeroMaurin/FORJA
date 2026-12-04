import { Text, View } from 'react-native';

export interface StatStripItem {
  label: string;
  value: string;
  unit?: string;
}

interface StatStripProps {
  items: readonly StatStripItem[];
}

/**
 * Tira de métricas estilo Strava: números grandes en tabular-nums separados
 * por líneas finas de 1 px, sin cajas ni íconos decorativos.
 */
export function StatStrip({ items }: StatStripProps) {
  return (
    <View className="flex-row border-b border-line py-4">
      {items.map((item, index) => (
        <View key={item.label} className={`flex-1 px-4 ${index > 0 ? 'border-l border-line' : ''}`}>
          <Text className="text-[12px] text-ink-muted">{item.label}</Text>
          <View className="mt-1 flex-row items-baseline gap-1">
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-[22px] font-bold text-ink"
            >
              {item.value}
            </Text>
            {item.unit ? <Text className="text-[12px] text-ink-muted">{item.unit}</Text> : null}
          </View>
        </View>
      ))}
    </View>
  );
}
