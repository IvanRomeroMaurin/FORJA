import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { type CardioRoutePoint, type CardioSplit, projectRouteToViewport } from '@forja/domain';
import { UI_COLORS } from '@/shared/ui/tokens';

interface CardioRouteSvgFallbackProps {
  points: readonly CardioRoutePoint[];
  splits: readonly CardioSplit[];
  height: number;
}

const START_COLOR = '#22C55E';

export function CardioRouteSvgFallback({ points, splits, height }: CardioRouteSvgFallbackProps) {
  const [width, setWidth] = useState(0);

  const fullSplitMarkers = useMemo(
    () =>
      splits
        .filter((split) => !split.isPartial)
        .map((split) => ({
          splitNumber: split.splitNumber,
          lat: split.marker.lat,
          lon: split.marker.lon,
        })),
    [splits],
  );

  const projected = useMemo(
    () => projectRouteToViewport(points, fullSplitMarkers, width, height, 24),
    [points, fullSplitMarkers, width, height],
  );

  const polylinePoints = projected ? projected.polyline.map((p) => `${p.x},${p.y}`).join(' ') : '';

  return (
    <View
      className="overflow-hidden rounded-xl bg-canvas"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {width > 0 && projected ? (
        <Svg width={width} height={height}>
          {[0.25, 0.5, 0.75].map((ratio) => (
            <Line
              key={`h-${ratio}`}
              x1={0}
              x2={width}
              y1={height * ratio}
              y2={height * ratio}
              stroke={UI_COLORS.border}
              strokeOpacity={0.45}
              strokeWidth={1}
            />
          ))}
          {[0.25, 0.5, 0.75].map((ratio) => (
            <Line
              key={`v-${ratio}`}
              x1={width * ratio}
              x2={width * ratio}
              y1={0}
              y2={height}
              stroke={UI_COLORS.border}
              strokeOpacity={0.45}
              strokeWidth={1}
            />
          ))}

          <Polyline
            points={polylinePoints}
            fill="none"
            stroke={UI_COLORS.accent}
            strokeOpacity={0.22}
            strokeWidth={10}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <Polyline
            points={polylinePoints}
            fill="none"
            stroke={UI_COLORS.accent}
            strokeWidth={3.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {projected.markers.map((marker) => (
            <Circle
              key={`m-bg-${marker.splitNumber}`}
              cx={marker.x}
              cy={marker.y}
              r={9}
              fill={UI_COLORS.surface}
              stroke={UI_COLORS.cardio}
              strokeWidth={1.5}
            />
          ))}
          {projected.markers.map((marker) => (
            <SvgText
              key={`m-txt-${marker.splitNumber}`}
              x={marker.x}
              y={marker.y + 3.5}
              fontSize={9}
              fontWeight="700"
              fill={UI_COLORS.ink}
              textAnchor="middle"
            >
              {marker.splitNumber}
            </SvgText>
          ))}

          <Circle
            cx={projected.start.x}
            cy={projected.start.y}
            r={6}
            fill={START_COLOR}
            stroke={UI_COLORS.bg}
            strokeWidth={2}
          />
          <Circle
            cx={projected.end.x}
            cy={projected.end.y}
            r={6}
            fill={UI_COLORS.accent}
            stroke={UI_COLORS.ink}
            strokeWidth={2}
          />
        </Svg>
      ) : (
        <View style={{ height }} />
      )}
    </View>
  );
}
