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
import { Award } from 'lucide-react-native';
import { UI_COLORS } from './tokens';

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

const START_COLOR = '#22C55E';

export function ShareSummaryCard({
  kind,
  badgeLabel,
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
  const accentColor = kind === 'cardio' ? UI_COLORS.cardio : UI_COLORS.accent;
  const isTwoByTwo = stats.length === 4;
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
              <Stop offset="0%" stopColor={accentColor} stopOpacity="0.24" />
              <Stop offset="65%" stopColor={accentColor} stopOpacity="0.06" />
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

      <View className="flex-1 justify-between p-5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <View className="h-2.5 w-2.5 rounded-sm bg-accent" />
            <Text className="text-[14px] font-extrabold tracking-[2.4px] text-white">FORJA</Text>
          </View>
          <View className="flex-row items-center gap-1.5 rounded-full bg-black/45 px-3 py-1">
            <View className="h-2 w-2 rounded-full" style={{ backgroundColor: accentColor }} />
            <Text className="text-[11px] font-bold tracking-[1px] text-white/90">{badgeLabel}</Text>
          </View>
        </View>

        <View className="flex-1 items-center justify-center py-2">
          {routeVisual ? (
            <Svg width={routeVisual.width} height={routeVisual.height}>
              <Polyline
                points={polylineString}
                fill="none"
                stroke="#000000"
                strokeOpacity={photoUri ? 0.45 : 0.25}
                strokeWidth={11}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <Polyline
                points={polylineString}
                fill="none"
                stroke={UI_COLORS.accent}
                strokeOpacity={0.34}
                strokeWidth={9}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <Polyline
                points={polylineString}
                fill="none"
                stroke={UI_COLORS.accent}
                strokeWidth={4}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <Circle
                cx={routeVisual.start.x}
                cy={routeVisual.start.y}
                r={5.5}
                fill={START_COLOR}
                stroke="#FFFFFF"
                strokeWidth={2}
              />
              <Circle
                cx={routeVisual.end.x}
                cy={routeVisual.end.y}
                r={5.5}
                fill={UI_COLORS.accent}
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            </Svg>
          ) : null}

          {!routeVisual && (prBanner || highlights.length > 0) ? (
            <View className="w-full items-start gap-2">
              {prBanner ? (
                <View className="flex-row items-center gap-1.5 rounded-full bg-accent/25 px-3 py-1.5">
                  <Award size={14} color={UI_COLORS.accent} strokeWidth={2.2} />
                  <Text className="text-[12px] font-bold text-white">{prBanner}</Text>
                </View>
              ) : null}
              {highlights.length > 0 ? (
                <View className="flex-row flex-wrap gap-1.5">
                  {highlights.slice(0, 4).map((item, idx) => (
                    <View key={`${item}-${idx}`} className="rounded-xl bg-black/45 px-2.5 py-1.5">
                      <Text numberOfLines={1} className="text-[12px] font-medium text-white/90">
                        {item}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
        </View>

        <View className="gap-3">
          <View>
            <Text className="text-[11px] font-semibold uppercase tracking-[1.2px] text-white/75">
              {dateLabel}
            </Text>
            <Text numberOfLines={1} className="mt-0.5 text-[24px] font-extrabold text-white">
              {title}
            </Text>
          </View>

          <View className={isTwoByTwo ? 'flex-row flex-wrap gap-y-2.5' : 'flex-row gap-3'}>
            {stats.map((stat) => (
              <View key={stat.label} className={isTwoByTwo ? 'w-1/2 pr-2' : 'flex-1'}>
                <Text className="text-[10px] font-semibold uppercase tracking-[1px] text-white/70">
                  {stat.label}
                </Text>
                <View className="mt-0.5 flex-row items-baseline gap-1">
                  <Text
                    style={{ fontVariant: ['tabular-nums'] }}
                    numberOfLines={1}
                    className="text-[22px] font-extrabold text-white"
                  >
                    {stat.value}
                  </Text>
                  {stat.unit ? (
                    <Text className="text-[12px] font-bold" style={{ color: accentColor }}>
                      {stat.unit}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
