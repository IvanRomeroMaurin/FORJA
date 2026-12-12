import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { Card } from '@/shared/ui/Card';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { UI_COLORS } from '@/shared/ui/tokens';
import { useDashboardController } from '../hooks/useDashboardController';
import { CaloriesBreakdownBar } from './CaloriesBreakdownBar';
import { distanceDisplay, weightDisplay } from './display';

export function DailySummaryCard() {
  const { todayReport, weightUnit, distanceUnit, openReports } = useDashboardController();
  const totalSessions = todayReport.workoutSessions + todayReport.cardioSessions;

  return (
    <View>
      <SectionHeader title="Resumen de hoy" actionLabel="Ver reportes" onAction={openReports} />
      <Pressable onPress={openReports} accessibilityRole="button" className="active:opacity-85">
        <Card>
          <CaloriesBreakdownBar
            totalKcal={todayReport.totalCaloriesKcal}
            basalKcal={todayReport.totalBasalCaloriesKcal}
            basalDetail="TMB diario"
            workoutKcal={todayReport.workoutCaloriesKcal}
            cardioKcal={todayReport.cardioCaloriesKcal}
            stepKcal={todayReport.stepCaloriesKcal}
            subtitle={
              todayReport.activeMinutes > 0
                ? `${todayReport.activeMinutes} min activos`
                : 'Sin sesiones aún'
            }
            workoutDetail={
              todayReport.workoutSessions > 0
                ? `${todayReport.workoutMinutes} min · ${weightDisplay(todayReport.volumeKg, weightUnit)} ${weightUnit}`
                : '0 sesiones'
            }
            cardioDetail={
              todayReport.cardioSessions > 0
                ? todayReport.cardioDistanceKm > 0
                  ? `${distanceDisplay(todayReport.cardioDistanceKm, distanceUnit)} ${distanceUnit}`
                  : `${todayReport.cardioMinutes} min`
                : '0 sesiones'
            }
            stepDetail={`${todayReport.steps.toLocaleString('es-AR')} pasos`}
          />

          <View className="mt-3 flex-row items-center justify-between border-t border-line pt-3">
            <Text className="text-[12px] text-ink-muted">
              {totalSessions === 0
                ? 'Tocá para ver reportes diario, semanal y mensual'
                : `${totalSessions} ${totalSessions === 1 ? 'entrenamiento hoy' : 'entrenamientos hoy'} · Ver detalle`}
            </Text>
            <ChevronRight size={16} color={UI_COLORS.inkSubtle} strokeWidth={2} />
          </View>
        </Card>
      </Pressable>
    </View>
  );
}
