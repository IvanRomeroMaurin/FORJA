import { Text, View } from 'react-native';
import { Flame } from 'lucide-react-native';
import { UI_COLORS } from '@/shared/ui/tokens';

interface CaloriesBreakdownBarProps {
  totalKcal: number;
  workoutKcal: number;
  cardioKcal: number;
  stepKcal: number;
  subtitle?: string;
  workoutDetail?: string;
  cardioDetail?: string;
  stepDetail?: string;
}

export function CaloriesBreakdownBar({
  totalKcal,
  workoutKcal,
  cardioKcal,
  stepKcal,
  subtitle,
  workoutDetail,
  cardioDetail,
  stepDetail,
}: CaloriesBreakdownBarProps) {
  const denom = Math.max(1, totalKcal);
  const workoutPct = (workoutKcal / denom) * 100;
  const cardioPct = (cardioKcal / denom) * 100;
  const stepPct = (stepKcal / denom) * 100;

  return (
    <View className="gap-3">
      <View className="flex-row items-baseline justify-between gap-2">
        <View className="flex-row items-baseline gap-1.5">
          <Flame size={20} color={UI_COLORS.accent} strokeWidth={2.2} />
          <Text
            style={{ fontVariant: ['tabular-nums'] }}
            className="text-[32px] font-extrabold leading-none text-ink"
          >
            {totalKcal.toLocaleString('es-AR')}
          </Text>
          <Text className="text-[14px] font-semibold text-ink-muted">kcal</Text>
        </View>
        {subtitle ? <Text className="text-[12px] text-ink-muted">{subtitle}</Text> : null}
      </View>

      <View className="h-2.5 w-full flex-row overflow-hidden rounded-full bg-surface-pressed">
        {totalKcal > 0 ? (
          <>
            {workoutKcal > 0 ? (
              <View style={{ width: `${workoutPct}%`, backgroundColor: UI_COLORS.accent }} />
            ) : null}
            {cardioKcal > 0 ? (
              <View style={{ width: `${cardioPct}%`, backgroundColor: UI_COLORS.cardio }} />
            ) : null}
            {stepKcal > 0 ? (
              <View style={{ width: `${stepPct}%`, backgroundColor: UI_COLORS.steps }} />
            ) : null}
          </>
        ) : null}
      </View>

      <View className="flex-row justify-between gap-2 pt-0.5">
        <View className="flex-1">
          <View className="flex-row items-center gap-1.5">
            <View className="h-2 w-2 rounded-full" style={{ backgroundColor: UI_COLORS.accent }} />
            <Text className="text-[11px] font-medium text-ink-muted">Fuerza</Text>
          </View>
          <Text
            style={{ fontVariant: ['tabular-nums'] }}
            className="mt-0.5 text-[14px] font-bold text-ink"
          >
            {workoutKcal.toLocaleString('es-AR')} kcal
          </Text>
          {workoutDetail ? (
            <Text className="text-[11px] text-ink-subtle">{workoutDetail}</Text>
          ) : null}
        </View>

        <View className="flex-1">
          <View className="flex-row items-center gap-1.5">
            <View className="h-2 w-2 rounded-full" style={{ backgroundColor: UI_COLORS.cardio }} />
            <Text className="text-[11px] font-medium text-ink-muted">Cardio</Text>
          </View>
          <Text
            style={{ fontVariant: ['tabular-nums'] }}
            className="mt-0.5 text-[14px] font-bold text-ink"
          >
            {cardioKcal.toLocaleString('es-AR')} kcal
          </Text>
          {cardioDetail ? (
            <Text className="text-[11px] text-ink-subtle">{cardioDetail}</Text>
          ) : null}
        </View>

        <View className="flex-1">
          <View className="flex-row items-center gap-1.5">
            <View className="h-2 w-2 rounded-full" style={{ backgroundColor: UI_COLORS.steps }} />
            <Text className="text-[11px] font-medium text-ink-muted">Pasos</Text>
          </View>
          <Text
            style={{ fontVariant: ['tabular-nums'] }}
            className="mt-0.5 text-[14px] font-bold text-ink"
          >
            {stepKcal.toLocaleString('es-AR')} kcal
          </Text>
          {stepDetail ? <Text className="text-[11px] text-ink-subtle">{stepDetail}</Text> : null}
        </View>
      </View>
    </View>
  );
}
