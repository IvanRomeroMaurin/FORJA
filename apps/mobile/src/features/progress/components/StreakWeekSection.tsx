import { View } from 'react-native';
import { ListRow } from '@/shared/ui/ListRow';
import { StatStrip } from '@/shared/ui/StatStrip';
import { useDashboardController } from '../hooks/useDashboardController';
import { distanceDisplay, weightDisplay } from './display';

export function StreakWeekSection() {
  const { streak, week, weightUnit, distanceUnit, openHistory, openProgress } =
    useDashboardController();

  return (
    <View>
      <StatStrip
        items={[
          {
            label: 'Racha',
            value: String(streak.current),
            unit: streak.current === 1 ? 'día' : 'días',
          },
          { label: 'Mejor racha', value: String(streak.longest), unit: 'días' },
          { label: 'Activos esta semana', value: `${week.activeDays}/7` },
        ]}
      />
      <StatStrip
        items={[
          {
            label: 'Fuerza semana',
            value: weightDisplay(week.volumeKg, weightUnit),
            unit: weightUnit,
          },
          {
            label: 'Cardio semana',
            value: distanceDisplay(week.cardioDistanceKm, distanceUnit),
            unit: distanceUnit,
          },
          { label: 'Pasos semana', value: week.steps.toLocaleString('es-AR') },
        ]}
      />
      <ListRow
        title="Historial"
        subtitle="Calendario semanal y mensual con tus sesiones"
        showChevron
        onPress={openHistory}
      />
      <ListRow
        title="Progreso"
        subtitle="PRs por ejercicio, volumen semanal y cardio"
        showChevron
        onPress={openProgress}
      />
    </View>
  );
}
