import { Text, View } from 'react-native';
import { Flame } from 'lucide-react-native';
import { UI_COLORS } from '@/shared/ui/tokens';

interface CaloriesBreakdownBarProps {
  totalKcal: number;
  workoutKcal: number;
  cardioKcal: number;
  stepKcal: number;
  basalKcal?: number;
  basalDetail?: string;
  subtitle?: string;
  workoutDetail?: string;
  cardioDetail?: string;
  stepDetail?: string;
}

interface BreakdownItemProps {
  color: string;
  label: string;
  kcal: number;
  detail?: string;
}

function BreakdownItem({ color, label, kcal, detail }: BreakdownItemProps) {
  return (
    <View className="flex-1">
      <View className="flex-row items-center gap-1.5">
        <View className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
        <Text className="text-[11px] font-medium text-ink-muted">{label}</Text>
      </View>
      <Text
        style={{ fontVariant: ['tabular-nums'] }}
        className="mt-0.5 text-[14px] font-bold text-ink"
      >
        {kcal.toLocaleString('es-AR')} kcal
      </Text>
      {detail ? <Text className="text-[11px] text-ink-subtle">{detail}</Text> : null}
    </View>
  );
}

export function CaloriesBreakdownBar({
  totalKcal,
  workoutKcal,
  cardioKcal,
  stepKcal,
  basalKcal = 0,
  basalDetail,
  subtitle,
  workoutDetail,
  cardioDetail,
  stepDetail,
}: CaloriesBreakdownBarProps) {
  const hasBasal = basalKcal > 0;
  const grandTotal = hasBasal ? basalKcal + totalKcal : totalKcal;
  const denom = Math.max(1, grandTotal);
  const basalPct = hasBasal ? (basalKcal / denom) * 100 : 0;
  const workoutPct = (workoutKcal / denom) * 100;
  const cardioPct = (cardioKcal / denom) * 100;
  const stepPct = (stepKcal / denom) * 100;

  return (
    <View className="gap-3">
      <View className="gap-1">
        <View className="flex-row items-baseline justify-between gap-2">
          <View className="flex-row items-baseline gap-1.5">
            <Flame size={20} color={UI_COLORS.accent} strokeWidth={2.2} />
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-[32px] font-extrabold leading-none text-ink"
            >
              {grandTotal.toLocaleString('es-AR')}
            </Text>
            <Text className="text-[14px] font-semibold text-ink-muted">kcal</Text>
          </View>
          {subtitle ? <Text className="text-[12px] text-ink-muted">{subtitle}</Text> : null}
        </View>
        {hasBasal ? (
          <Text style={{ fontVariant: ['tabular-nums'] }} className="text-[12px] text-ink-muted">
            Basal {basalKcal.toLocaleString('es-AR')} + Ejercicio{' '}
            {totalKcal.toLocaleString('es-AR')} kcal
          </Text>
        ) : null}
      </View>

      <View className="h-2.5 w-full flex-row overflow-hidden rounded-full bg-surface-pressed">
        {grandTotal > 0 ? (
          <>
            {hasBasal ? (
              <View style={{ width: `${basalPct}%`, backgroundColor: UI_COLORS.inkSubtle }} />
            ) : null}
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

      {hasBasal ? (
        <View className="gap-2.5 pt-0.5">
          <View className="flex-row justify-between gap-2">
            <BreakdownItem
              color={UI_COLORS.inkSubtle}
              label="Basal (TMB)"
              kcal={basalKcal}
              detail={basalDetail}
            />
            <BreakdownItem
              color={UI_COLORS.accent}
              label="Fuerza"
              kcal={workoutKcal}
              detail={workoutDetail}
            />
          </View>
          <View className="flex-row justify-between gap-2">
            <BreakdownItem
              color={UI_COLORS.cardio}
              label="Cardio"
              kcal={cardioKcal}
              detail={cardioDetail}
            />
            <BreakdownItem
              color={UI_COLORS.steps}
              label="Pasos"
              kcal={stepKcal}
              detail={stepDetail}
            />
          </View>
        </View>
      ) : (
        <View className="flex-row justify-between gap-2 pt-0.5">
          <BreakdownItem
            color={UI_COLORS.accent}
            label="Fuerza"
            kcal={workoutKcal}
            detail={workoutDetail}
          />
          <BreakdownItem
            color={UI_COLORS.cardio}
            label="Cardio"
            kcal={cardioKcal}
            detail={cardioDetail}
          />
          <BreakdownItem
            color={UI_COLORS.steps}
            label="Pasos"
            kcal={stepKcal}
            detail={stepDetail}
          />
        </View>
      )}
    </View>
  );
}
