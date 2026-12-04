import { Text, View } from 'react-native';
import { Flame } from 'lucide-react-native';
import { Card } from '@/shared/ui/Card';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { StatStrip } from '@/shared/ui/StatStrip';
import { UI_COLORS } from '@/shared/ui/tokens';
import { useDashboardController } from '../hooks/useDashboardController';
import { distanceDisplay, weightDisplay } from './display';
import { WeekStrip } from './WeekStrip';

export function StreakWeekSection() {
  const { streak, week, weekDays, weightUnit, distanceUnit, openProgress } =
    useDashboardController();

  return (
    <View>
      <View className="pt-2">
        <Card>
          <View className="flex-row items-center justify-between pb-4">
            <View className="flex-row items-center gap-2">
              <Flame size={22} color={UI_COLORS.accent} strokeWidth={2} />
              <Text className="text-[17px] font-bold text-ink">
                {streak.current} {streak.current === 1 ? 'día' : 'días'} de racha
              </Text>
            </View>
            <Text className="text-[13px] text-ink-muted">Mejor: {streak.longest}</Text>
          </View>
          <WeekStrip days={weekDays} />
        </Card>
      </View>

      <SectionHeader title="Esta semana" actionLabel="Ver progreso" onAction={openProgress} />
      <StatStrip
        items={[
          {
            label: 'Fuerza',
            value: weightDisplay(week.volumeKg, weightUnit),
            unit: weightUnit,
            color: UI_COLORS.accent,
          },
          {
            label: 'Cardio',
            value: distanceDisplay(week.cardioDistanceKm, distanceUnit),
            unit: distanceUnit,
            color: UI_COLORS.cardio,
          },
          {
            label: 'Pasos',
            value: week.steps.toLocaleString('es-AR'),
            color: UI_COLORS.steps,
          },
        ]}
      />
    </View>
  );
}
