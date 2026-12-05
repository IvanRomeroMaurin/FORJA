import { Pressable, ScrollView, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { BarChart } from '@/shared/ui/BarChart';
import { Card } from '@/shared/ui/Card';
import { ListRow } from '@/shared/ui/ListRow';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { StatStrip } from '@/shared/ui/StatStrip';
import { UI_COLORS } from '@/shared/ui/tokens';
import { UnderlineTabs } from '@/shared/ui/UnderlineTabs';
import { useReportsController } from '../hooks/useReportsController';
import { CaloriesBreakdownBar } from './CaloriesBreakdownBar';
import { CARDIO_LABEL, distanceDisplay, durationLabel, shortDate, weightDisplay } from './display';

export function ReportsScreen() {
  const c = useReportsController();
  const { report } = c;
  const totalSessions = report.workoutSessions + report.cardioSessions;

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader
        title="Reportes"
        onBack={c.goBack}
        rightAction={
          !c.isCurrentPeriod ? (
            <Pressable
              onPress={c.goToCurrent}
              className="min-h-[36px] justify-center rounded-full bg-surface px-3.5"
              accessibilityRole="button"
            >
              <Text className="text-[13px] font-semibold text-accent">Actual</Text>
            </Pressable>
          ) : undefined
        }
      />

      <UnderlineTabs
        items={[
          { key: 'daily', label: 'Diario' },
          { key: 'weekly', label: 'Semanal' },
          { key: 'monthly', label: 'Mensual' },
        ]}
        activeKey={c.period}
        onChange={c.setPeriod}
      />

      <View className="flex-row items-center justify-between border-b border-line bg-canvas px-2 py-1">
        <Pressable
          onPress={c.previous}
          className="h-11 w-11 items-center justify-center active:opacity-70"
          accessibilityLabel="Período anterior"
        >
          <ChevronLeft size={20} color={UI_COLORS.ink} strokeWidth={1.75} />
        </Pressable>
        <Text className="text-[15px] font-semibold text-ink">{c.periodLabel}</Text>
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

      <ScrollView
        contentContainerStyle={{ paddingBottom: 40, paddingTop: 12 }}
        showsVerticalScrollIndicator={false}
      >
        <Card>
          <Text className="pb-2 text-[13px] font-semibold text-ink-muted">
            Gasto calórico estimado
          </Text>
          <CaloriesBreakdownBar
            totalKcal={report.totalCaloriesKcal}
            workoutKcal={report.workoutCaloriesKcal}
            cardioKcal={report.cardioCaloriesKcal}
            stepKcal={report.stepCaloriesKcal}
            subtitle={
              c.period === 'daily'
                ? `${report.activeMinutes} min activos`
                : `Prom. ${report.avgDailyCaloriesKcal.toLocaleString('es-AR')} kcal/día`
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
              {c.activeDaysBreakdown.length === 0 ? (
                <Text className="px-5 pt-2 text-[14px] text-ink-muted">
                  Sin actividad registrada en este período.
                </Text>
              ) : (
                c.activeDaysBreakdown.map((day) => (
                  <ListRow
                    key={day.dateKey}
                    title={shortDate(day.dateKey)}
                    subtitle={`${day.steps.toLocaleString('es-AR')} pasos${
                      day.sessionsCount > 0
                        ? ` · ${day.sessionsCount} ${day.sessionsCount === 1 ? 'entreno' : 'entrenos'}`
                        : ''
                    }`}
                    rightText={`${day.totalCaloriesKcal.toLocaleString('es-AR')} kcal`}
                    showChevron
                    onPress={() => c.jumpToDay(day.dateKey)}
                  />
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
