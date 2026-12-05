import { Text, View } from 'react-native';
import type { CardioSplit } from '@forja/domain';
import { formatClock, formatPace } from '@/shared/lib/format';
import { UI_COLORS } from '@/shared/ui/tokens';
import { type DistanceUnit, distanceToDisplay, paceForUnit } from '../hooks/activity-format';

interface CardioSplitsCardProps {
  splits: readonly CardioSplit[];
  distanceUnit: DistanceUnit;
}

export function CardioSplitsCard({ splits, distanceUnit }: CardioSplitsCardProps) {
  if (splits.length === 0) {
    return null;
  }

  const fullSplits = splits.filter((s) => !s.isPartial);
  const reference = fullSplits.length > 0 ? fullSplits : splits;
  const fastestPace = Math.min(...reference.map((s) => s.paceMinPerKm));
  const slowestPace = Math.max(...reference.map((s) => s.paceMinPerKm));
  const paceSpan = slowestPace - fastestPace;
  const paceSuffix = distanceUnit === 'mi' ? '/mi' : '/km';
  const title = distanceUnit === 'mi' ? 'Parciales por milla' : 'Parciales por km';

  return (
    <View className="mx-4 mb-3 rounded-2xl bg-surface p-4">
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-[15px] font-semibold text-ink">{title}</Text>
        <Text className="text-[12px] text-ink-muted">Ritmo · Tiempo</Text>
      </View>

      <View className="gap-2.5">
        {splits.map((split) => {
          const displayPace = paceForUnit(split.paceMinPerKm, distanceUnit);
          const isFastest =
            !split.isPartial && fullSplits.length > 1 && split.paceMinPerKm === fastestPace;
          // Más rápido = barra más larga (como Strava/Garmin), acotada entre 30% y 100%.
          const speedRatio =
            paceSpan <= 0.01
              ? 1
              : Math.max(
                  0.3,
                  Math.min(1, 1 - ((split.paceMinPerKm - fastestPace) / paceSpan) * 0.7),
                );

          const partialDisplay = distanceToDisplay(split.distanceMeters / 1000, distanceUnit);
          const label = split.isPartial
            ? `${partialDisplay?.toLocaleString('es-AR', { maximumFractionDigits: 2 }) ?? '0'} ${distanceUnit}`
            : `${split.splitNumber}`;

          return (
            <View
              key={`${split.splitNumber}-${split.isPartial ? 'p' : 'f'}`}
              className="flex-row items-center gap-3"
            >
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="w-12 text-[13px] font-semibold text-ink-muted"
              >
                {label}
              </Text>
              <View className="h-2.5 flex-1 overflow-hidden rounded-full bg-canvas">
                <View
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.round(speedRatio * 100)}%`,
                    backgroundColor: isFastest ? UI_COLORS.accent : UI_COLORS.cardio,
                  }}
                />
              </View>
              <View className="w-28 flex-row items-baseline justify-end gap-2">
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className={`text-[13px] font-semibold ${isFastest ? 'text-accent' : 'text-ink'}`}
                >
                  {formatPace(displayPace)} {paceSuffix}
                </Text>
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="text-[12px] text-ink-muted"
                >
                  {formatClock(split.durationSeconds)}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
