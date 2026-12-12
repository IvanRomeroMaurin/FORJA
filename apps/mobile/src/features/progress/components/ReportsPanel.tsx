import { Pressable, ScrollView, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { BarChart } from '@/shared/ui/BarChart';
import { Card } from '@/shared/ui/Card';
import { ListRow } from '@/shared/ui/ListRow';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { SegmentedControl } from '@/shared/ui/SegmentedControl';
import { StatStrip } from '@/shared/ui/StatStrip';
import { UI_COLORS } from '@/shared/ui/tokens';
import { type ReportPeriod, useReportsController } from '../hooks/useReportsController';
import { CaloriesBreakdownBar } from './CaloriesBreakdownBar';
import { CARDIO_LABEL, distanceDisplay, durationLabel, shortDate, weightDisplay } from './display';

const PERIOD_OPTIONS: readonly { value: ReportPeriod; label: string }[] = [
  { value: 'daily', label: 'Diario' },
  { value: 'weekly', label: 'Semanal' },
  { value: 'monthly', label: 'Mensual' },
];

export function ReportsPanel() {
  const c = useReportsController();
  const { report } = c;
  const totalSessions = report.workoutSessions + report.cardioSessions;

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
      <View className="px-4 pt-3 pb-1">
        <SegmentedControl
          options={PERIOD_OPTIONS}
          selectedValue={c.period}
          onSelect={c.setPeriod}
        />
      </View>

      <View className="flex-row items-center justify-between px-2 py-1">
        <Pressable
          onPress={c.previous}
          className="h-11 w-11 items-center justify-center active:opacity-70"
          accessibilityLabel="Período anterior"
        >
          <ChevronLeft size={20} color={UI_COLORS.ink} strokeWidth={1.75} />
        </Pressable>
        <View className="flex-row items-center gap-2">
          <Text className="text-[15px] font-semibold text-ink">{c.periodLabel}</Text>
          {!c.isCurrentPeriod ? (
            <Pressable
              onPress={c.goToCurrent}
              className="rounded-full bg-surface px-2.5 py-1 active:opacity-70"
              accessibilityRole="button"
            >
              <Text className="text-[11px] font-semibold text-accent">Actual</Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable
          onPress={c.next}
          disabled={c.isCurrentPeriod}
          className="h-11 w-11 items-center justify-center active:opacity-70"
          accessibilityLabel="Período siguiente"
        >
          <ChevronRight
            size={20}
            color={c.isCurrentPeriod ? UI_COLORS.inkSubtle : UI_COLORS.ink}
            strokeWidth={1.75}
          />
        </Pressable>
      </View>

      <Card>
        <Text className="pb-2 text-[13px] font-semibold text-ink-muted">
          {report.basalDailyKcal > 0 ? 'Gasto calórico total' : 'Gasto calórico estimado'}
        </Text>
        <CaloriesBreakdownBar
          totalKcal={report.totalCaloriesKcal}
          basalKcal={report.totalBasalCaloriesKcal}
          basalDetail={
            c.period === 'daily'
              ? 'TMB diario'
              : `${report.basalDailyKcal.toLocaleString('es-AR')} kcal/día`
          }
          workoutKcal={report.workoutCaloriesKcal}
          cardioKcal={report.cardioCaloriesKcal}
          stepKcal={report.stepCaloriesKcal}
          subtitle={
            c.period === 'daily'
              ? `${report.activeMinutes} min activos`
              : `Prom. ${(report.basalDailyKcal > 0
                  ? report.avgDailyExpenditureKcal
                  : report.avgDailyCaloriesKcal
                ).toLocaleString('es-AR')} kcal/día`
          }
          workoutDetail={`${report.workoutSessions} ${report.workoutSessions === 1 ? 'sesión' : 'sesiones'}`}
          cardioDetail={`${report.cardioSessions} ${report.cardioSessions === 1 ? 'sesión' : 'sesiones'}`}
          stepDetail={`${report.steps.toLocaleString('es-AR')} pasos`}
        />
      </Card>

      <View className="pt-2">
        <StatStrip
          items={[
            {
              label: 'Tiempo activo',
              value: String(report.activeMinutes),
              unit: 'min',
              color: UI_COLORS.accent,
            },
            {
              label: 'Sesiones',
              value: String(totalSessions),
            },
            c.period === 'daily'
              ? {
                  label: 'Distancia',
                  value: distanceDisplay(report.cardioDistanceKm, c.distanceUnit),
                  unit: c.distanceUnit,
                  color: UI_COLORS.cardio,
                }
              : {
                  label: 'Días activos',
                  value: `${report.activeDays}/${report.elapsedDays}`,
                },
          ]}
        />
        <StatStrip
          items={[
            {
              label: 'Volumen',
              value: weightDisplay(report.volumeKg, c.weightUnit),
              unit: c.weightUnit,
            },
            {
              label: 'Cardio',
              value: distanceDisplay(report.cardioDistanceKm, c.distanceUnit),
              unit: c.distanceUnit,
              color: UI_COLORS.cardio,
            },
            {
              label: 'Pasos',
              value: report.steps.toLocaleString('es-AR'),
              color: UI_COLORS.steps,
            },
          ]}
        />
      </View>

      {c.chartData.length > 0 ? (
        <View className="pt-3">
          <Card>
            <Text className="pb-3 text-[15px] font-bold text-ink">
              {c.period === 'weekly' ? 'Calorías por día' : 'Calorías por semana del mes'}
            </Text>
            <BarChart
              data={c.chartData}
              color={UI_COLORS.accent}
              formatValue={(value) => `${value}`}
            />
          </Card>
        </View>
      ) : null}

      {c.period === 'daily' ? (
        <View className="pt-2">
          <SectionHeader title="Actividad del día" />
          {c.dayStepLog ? (
            <ListRow
              title="Pasos del día"
              subtitle={`${distanceDisplay(c.dayStepLog.distanceKm, c.distanceUnit)} ${c.distanceUnit} · Meta ${c.dailyStepGoal.toLocaleString('es-AR')}`}
              rightText={`${c.dayStepLog.caloriesKcal} kcal`}
            />
          ) : null}
          {c.dayWorkouts.map((workout) => (
            <ListRow
              key={workout.id}
              title={workout.title}
              subtitle={`Gym · ${workout.durationMinutes} min · ${weightDisplay(workout.volumeKg, c.weightUnit)} ${c.weightUnit}`}
              rightText={`${workout.caloriesKcal} kcal`}
              showChevron
              onPress={() => c.openWorkout(workout.id)}
            />
          ))}
          {c.dayCardio.map((session) => (
            <ListRow
              key={session.id}
              title={CARDIO_LABEL[session.discipline]}
              subtitle={`${durationLabel(session.durationSeconds)}${
                session.distanceKm
                  ? ` · ${distanceDisplay(session.distanceKm, c.distanceUnit)} ${c.distanceUnit}`
                  : ''
              }`}
              rightText={`${session.caloriesKcal} kcal`}
              showChevron
              onPress={() => c.openCardio(session.id)}
            />
          ))}
          {!c.dayStepLog && c.dayWorkouts.length === 0 && c.dayCardio.length === 0 ? (
            <Text className="px-5 pt-2 text-[14px] text-ink-muted">
              No hay actividad registrada para este día.
            </Text>
          ) : null}
        </View>
      ) : (
        <>
          {c.cardioTotals.length > 0 ? (
            <View className="pt-2">
              <SectionHeader title="Cardio por disciplina" />
              {c.cardioTotals.map((total) => (
                <ListRow
                  key={total.discipline}
                  title={CARDIO_LABEL[total.discipline]}
                  subtitle={`${total.sessions} ${total.sessions === 1 ? 'sesión' : 'sesiones'}${
                    total.distanceKm > 0
                      ? ` · ${distanceDisplay(total.distanceKm, c.distanceUnit)} ${c.distanceUnit}`
                      : ''
                  }`}
                  rightText={durationLabel(total.durationSeconds)}
                />
              ))}
            </View>
          ) : null}

          <View className="pt-2">
            <SectionHeader title="Detalle por día" />
            {c.dailyBreakdown.length === 0 ? (
              <Text className="px-5 pt-2 text-[14px] text-ink-muted">
                Sin días transcurridos en este período.
              </Text>
            ) : (
              c.dailyBreakdown.map((day) => {
                const displayKcal =
                  day.basalCaloriesKcal > 0 ? day.totalExpenditureKcal : day.totalCaloriesKcal;
                const activityParts: string[] = [];
                if (day.basalCaloriesKcal > 0) {
                  activityParts.push(
                    `Basal ${day.basalCaloriesKcal.toLocaleString('es-AR')} + Ej. ${day.totalCaloriesKcal.toLocaleString('es-AR')}`,
                  );
                } else {
                  activityParts.push(`${day.steps.toLocaleString('es-AR')} pasos`);
                }
                if (day.sessionsCount > 0) {
                  activityParts.push(
                    `${day.sessionsCount} ${day.sessionsCount === 1 ? 'entreno' : 'entrenos'}`,
                  );
                }
                return (
                  <ListRow
                    key={day.dateKey}
                    title={shortDate(day.dateKey)}
                    subtitle={activityParts.join(' · ')}
                    rightText={`${displayKcal.toLocaleString('es-AR')} kcal`}
                    showChevron
                    onPress={() => c.jumpToDay(day.dateKey)}
                  />
                );
              })
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}
