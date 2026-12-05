import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Polyline,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

export type ShareCardAspect = 'story' | 'square';

export interface ShareSummaryStat {
  label: string;
  value: string;
  unit?: string;
}

export interface ShareRouteVisual {
  polyline: ReadonlyArray<{ x: number; y: number }>;
  start: { x: number; y: number };
  end: { x: number; y: number };
  width: number;
  height: number;
}

export interface ShareSummaryCardProps {
  kind: 'cardio' | 'gym';
  badgeLabel: string;
  title: string;
  dateLabel: string;
  stats: readonly ShareSummaryStat[];
  highlights?: readonly string[];
  prBanner?: string | null;
  routeVisual?: ShareRouteVisual | null;
  photoUri?: string | null;
  aspect: ShareCardAspect;
  cardWidth: number;
}

const SHADOW = {
  textShadowColor: 'rgba(0,0,0,0.55)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 6,
} as const;

export function ShareSummaryCard({
  title,
  dateLabel,
  stats,
  highlights = [],
  prBanner,
  routeVisual,
  photoUri,
  aspect,
  cardWidth,
}: ShareSummaryCardProps) {
  const cardHeight = Math.round(aspect === 'story' ? cardWidth * (16 / 9) : cardWidth);
  const polylineString = routeVisual
    ? routeVisual.polyline.map((point) => `${point.x},${point.y}`).join(' ')
    : '';

  return (
    <View
      collapsable={false}
      style={{ width: cardWidth, height: cardHeight }}
      className="overflow-hidden rounded-3xl bg-canvas"
    >
      {photoUri ? (
        <Image source={{ uri: photoUri }} resizeMode="cover" style={StyleSheet.absoluteFill} />
      ) : (
        <Svg width={cardWidth} height={cardHeight} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="forjaBg" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#141416" />
              <Stop offset="55%" stopColor="#1A1817" />
              <Stop offset="100%" stopColor="#0E0E10" />
            </LinearGradient>
            <RadialGradient id="forjaGlow" cx="50%" cy="42%" r="58%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.08" />
              <Stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.02" />
              <Stop offset="100%" stopColor="#121212" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={cardWidth} height={cardHeight} fill="url(#forjaBg)" />
          <Rect x={0} y={0} width={cardWidth} height={cardHeight} fill="url(#forjaGlow)" />
        </Svg>
      )}

      {photoUri ? (
        <Svg width={cardWidth} height={cardHeight} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="photoScrim" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#000000" stopOpacity="0.62" />
              <Stop offset="26%" stopColor="#000000" stopOpacity="0.14" />
              <Stop offset="52%" stopColor="#000000" stopOpacity="0.22" />
              <Stop offset="100%" stopColor="#08080A" stopOpacity="0.9" />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={cardWidth} height={cardHeight} fill="url(#photoScrim)" />
        </Svg>
      ) : null}

      <View className="flex-1 justify-between p-6">
        <View>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[SHADOW, { fontSize: cardWidth * 0.17, letterSpacing: -1.5 }]}
            className="font-black uppercase text-white"
          >
            {title}
          </Text>
          <Text
            style={SHADOW}
            className="mt-1 text-[11px] font-semibold uppercase tracking-[2px] text-white"
          >
            {dateLabel}
          </Text>
        </View>

        <View className="flex-1 flex-row items-end justify-between pt-3">
          <View className="flex-1 items-start justify-end pb-2">
            {routeVisual ? (
              <Svg width={routeVisual.width} height={routeVisual.height}>
                <Polyline
                  points={polylineString}
                  fill="none"
                  stroke="#000000"
                  strokeOpacity={0.35}
                  strokeWidth={8}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <Polyline
                  points={polylineString}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={4}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <Circle cx={routeVisual.start.x} cy={routeVisual.start.y} r={4.5} fill="#FFFFFF" />
                <Circle
                  cx={routeVisual.end.x}
                  cy={routeVisual.end.y}
                  r={4.5}
                  fill="#FFFFFF"
                  stroke="#000000"
                  strokeOpacity={0.5}
                  strokeWidth={1.5}
                />
              </Svg>
            ) : prBanner || highlights.length > 0 ? (
              <View className="gap-1">
                {prBanner ? (
                  <Text
                    style={SHADOW}
                    className="text-[13px] font-bold uppercase tracking-[1px] text-white"
                  >
                    {prBanner}
                  </Text>
                ) : null}
                {highlights.slice(0, 4).map((item, idx) => (
                  <Text
                    key={`${item}-${idx}`}
                    numberOfLines={1}
                    style={SHADOW}
                    className="text-[13px] font-medium text-white"
                  >
                    {item}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>

          <View className="items-end gap-3">
            {stats.map((stat) => (
              <View key={stat.label} className="items-end">
                <Text style={SHADOW} className="text-[13px] font-medium text-white">
                  {stat.label}
                </Text>
                <View className="flex-row items-baseline gap-1">
                  <Text
                    style={[SHADOW, { fontVariant: ['tabular-nums'], letterSpacing: -0.5 }]}
                    numberOfLines={1}
                    className="text-[30px] font-bold text-white"
                  >
                    {stat.value}
                  </Text>
                  {stat.unit ? (
                    <Text style={SHADOW} className="text-[16px] font-semibold text-white">
                      {stat.unit}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        </View>

        <Text
          style={SHADOW}
          className="mt-3 text-center text-[20px] font-black tracking-[5px] text-white"
        >
          FORJA
        </Text>
      </View>
    </View>
  );
}
