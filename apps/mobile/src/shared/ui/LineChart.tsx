import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { UI_COLORS } from './tokens';

export interface LineChartPoint {
  label: string;
  value: number;
}

interface LineChartProps {
  points: readonly LineChartPoint[];
  height?: number;
  color?: string;
  formatValue?: (value: number) => string;
}

const PAD_X = 12;
const PAD_Y = 14;

/** Evolución en el tiempo: línea con puntos, líneas guía de mínimo y máximo y etiquetas en los extremos. */
export function LineChart({
  points,
  height = 150,
  color = UI_COLORS.accent,
  formatValue = (value) => String(Math.round(value)),
}: LineChartProps) {
  const [width, setWidth] = useState(0);
  if (points.length === 0) {
    return null;
  }

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const innerW = Math.max(0, width - PAD_X * 2);
  const innerH = height - PAD_Y * 2;
  const x = (index: number) =>
    PAD_X + (points.length === 1 ? innerW / 2 : (index / (points.length - 1)) * innerW);
  const y = (value: number) => PAD_Y + innerH - ((value - min) / span) * innerH;
  const path = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <View className="flex-row justify-between">
        <Text style={{ fontVariant: ['tabular-nums'] }} className="text-[12px] text-ink-muted">
          Máx {formatValue(max)}
        </Text>
        <Text style={{ fontVariant: ['tabular-nums'] }} className="text-[12px] text-ink-muted">
          Mín {formatValue(min)}
        </Text>
      </View>
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Line
            x1={PAD_X}
            x2={width - PAD_X}
            y1={y(max)}
            y2={y(max)}
            stroke={UI_COLORS.border}
            strokeWidth={1}
          />
          <Line
            x1={PAD_X}
            x2={width - PAD_X}
            y1={y(min)}
            y2={y(min)}
            stroke={UI_COLORS.border}
            strokeWidth={1}
          />
          {points.length > 1 ? (
            <Polyline
              points={path}
              fill="none"
              stroke={color}
              strokeWidth={3}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null}
          {points.map((p, i) => (
            <Circle
              key={`${p.label}-${i}`}
              cx={x(i)}
              cy={y(p.value)}
              r={i === points.length - 1 ? 6 : 4}
              fill={i === points.length - 1 ? color : UI_COLORS.surface}
              stroke={color}
              strokeWidth={2}
            />
          ))}
        </Svg>
      ) : (
        <View style={{ height }} />
      )}
      <View className="flex-row justify-between">
        <Text className="text-[12px] text-ink-muted">{points[0]?.label}</Text>
        <Text className="text-[12px] text-ink-muted">{points[points.length - 1]?.label}</Text>
      </View>
    </View>
  );
}
