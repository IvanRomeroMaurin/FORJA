import { Text, View } from 'react-native';
import { UI_COLORS } from './tokens';

export interface BarChartDatum {
  label: string;
  value: number;
}

interface BarChartProps {
  data: readonly BarChartDatum[];
  height?: number;
  color?: string;
  /** Pinta la última barra con el color pleno y las demás atenuadas (la semana actual). */
  highlightLast?: boolean;
  formatValue?: (value: number) => string;
}

/** Barras con vistas simples de View: sin ejes ni grilla, solo la forma y los valores clave. */
export function BarChart({
  data,
  height = 120,
  color = UI_COLORS.accent,
  highlightLast = true,
  formatValue,
}: BarChartProps) {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <View className="flex-row items-end gap-2" style={{ height: height + 38 }}>
      {data.map((datum, index) => {
        const isLast = index === data.length - 1;
        const barHeight = datum.value > 0 ? Math.max(6, (datum.value / max) * height) : 3;
        const emphasized = !highlightLast || isLast;
        return (
          <View key={`${datum.label}-${index}`} className="flex-1 items-center justify-end">
            <Text
              numberOfLines={1}
              style={{ fontVariant: ['tabular-nums'] }}
              className={`mb-1 text-[11px] ${emphasized ? 'text-ink' : 'text-ink-subtle'}`}
            >
              {datum.value > 0
                ? formatValue
                  ? formatValue(datum.value)
                  : String(datum.value)
                : ''}
            </Text>
            <View
              style={{
                height: barHeight,
                backgroundColor: datum.value > 0 ? color : UI_COLORS.borderStrong,
                opacity: datum.value > 0 && !emphasized ? 0.45 : 1,
              }}
              className="w-full rounded-lg"
            />
            <Text className="mt-1.5 text-[11px] text-ink-muted">{datum.label}</Text>
          </View>
        );
      })}
    </View>
  );
}
