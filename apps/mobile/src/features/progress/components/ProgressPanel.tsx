import { ScrollView, Text, View } from 'react-native';
import { kgToLb } from '@forja/domain';
import { BarChart } from '@/shared/ui/BarChart';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { Card } from '@/shared/ui/Card';
import { LineChart } from '@/shared/ui/LineChart';
import { ListRow } from '@/shared/ui/ListRow';
import { SegmentedControl } from '@/shared/ui/SegmentedControl';
import { StatStrip } from '@/shared/ui/StatStrip';
import { UI_COLORS } from '@/shared/ui/tokens';
import { type ProgressTab, useProgressController } from '../hooks/useProgressController';
import { CARDIO_LABEL, distanceDisplay, durationLabel, shortDate, weightDisplay } from './display';

const PROGRESS_OPTIONS: readonly { value: ProgressTab; label: string }[] = [
  { value: 'strength', label: 'Fuerza' },
  { value: 'volume', label: 'Volumen' },
  { value: 'cardio', label: 'Cardio' },
];

function shortWeekLabel(dateKey: string): string {
  return `${Number(dateKey.slice(8))}/${Number(dateKey.slice(5, 7))}`;
}

export function ProgressPanel() {
  const c = useProgressController();
  const volumeData = c.volumeSeries.map((point) => ({
    label: shortWeekLabel(point.weekStart),
    value: Math.round(c.weightUnit === 'lb' ? kgToLb(point.volumeKg) : point.volumeKg),
  }));
  const activeWeeks = c.volumeSeries.filter((point) => point.volumeKg > 0);
  const averageVolumeKg =
    activeWeeks.length === 0
      ? 0
      : activeWeeks.reduce((sum, point) => sum + point.volumeKg, 0) / activeWeeks.length;
  const maxCardioSeconds = Math.max(1, ...c.cardioTotals.map((t) => t.durationSeconds));

  return (
    <View className="flex-1">
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-4 py-3">
          <SegmentedControl options={PROGRESS_OPTIONS} selectedValue={c.tab} onSelect={c.setTab} />
        </View>

        {c.tab === 'strength' ? (
          c.exercises.length === 0 ? (
            <Text className="px-5 pt-4 text-[14px] text-ink-muted">
              Todavía no hay récords. Se arman solos al completar series que no sean de
              calentamiento.
            </Text>
          ) : (
            c.exercises.map((exercise) => (
              <ListRow
                key={exercise.exerciseId}
                title={exercise.name}
                subtitle={`1RM estimado ${weightDisplay(exercise.bestEstimated1Rm, c.weightUnit)} ${c.weightUnit}`}
                rightText={`${weightDisplay(exercise.bestWeightKg, c.weightUnit)} ${c.weightUnit}`}
                showChevron
                onPress={() => c.selectExercise(exercise)}
              />
            ))
          )
        ) : null}

        {c.tab === 'volume' ? (
          <View className="gap-3">
            <StatStrip
              items={[
                {
                  label: 'Promedio semanal',
                  value: weightDisplay(averageVolumeKg, c.weightUnit),
                  unit: c.weightUnit,
                  color: UI_COLORS.accent,
                },
                {
                  label: 'Esta semana',
                  value: weightDisplay(c.volumeSeries.at(-1)?.volumeKg ?? 0, c.weightUnit),
                  unit: c.weightUnit,
                },
              ]}
            />
            <Card>
              <Text className="pb-3 text-[15px] font-bold text-ink">Últimas 8 semanas</Text>
              <BarChart data={volumeData} color={UI_COLORS.accent} formatValue={(v) => String(v)} />
              <Text className="pt-3 text-[12px] text-ink-muted">
                Volumen efectivo en {c.weightUnit}, sin series de calentamiento.
              </Text>
            </Card>
          </View>
        ) : null}

        {c.tab === 'cardio' ? (
          c.cardioTotals.length === 0 ? (
            <Text className="px-5 pt-4 text-[14px] text-ink-muted">
              Todavía no registraste cardio.
            </Text>
          ) : (
            c.cardioTotals.map((total) => (
              <View key={total.discipline} className="mb-2">
                <Card>
                  <View className="flex-row items-baseline justify-between">
                    <Text className="text-[16px] font-bold text-ink">
                      {CARDIO_LABEL[total.discipline]}
                    </Text>
                    <Text
                      style={{ fontVariant: ['tabular-nums'] }}
                      className="text-[14px] font-semibold text-cardio"
                    >
                      {durationLabel(total.durationSeconds)}
                    </Text>
                  </View>
                  <View className="mt-2 h-2 w-full rounded-full bg-surface-pressed">
                    <View
                      className="h-2 rounded-full bg-cardio"
                      style={{
                        width: `${Math.max(4, (total.durationSeconds / maxCardioSeconds) * 100)}%`,
                      }}
                    />
                  </View>
                  <Text className="mt-2 text-[13px] text-ink-muted">
                    {total.sessions} {total.sessions === 1 ? 'sesión' : 'sesiones'}
                    {total.distanceKm > 0
                      ? ` · ${distanceDisplay(total.distanceKm, c.distanceUnit)} ${c.distanceUnit}`
                      : ''}
                  </Text>
                </Card>
              </View>
            ))
          )
        ) : null}
      </ScrollView>

      <BottomSheet
        visible={c.openExercise !== null}
        title={c.openExercise?.name ?? ''}
        onClose={() => c.selectExercise(null)}
      >
        {c.points.length === 0 ? (
          <Text className="text-[14px] text-ink-muted">Sin sesiones registradas.</Text>
        ) : (
          <View className="gap-4 pb-2">
            <Text className="text-[13px] text-ink-muted">1RM estimado por sesión</Text>
            <LineChart
              points={c.points.map((point) => ({
                label: shortDate(point.dateKey),
                value:
                  c.weightUnit === 'lb' ? kgToLb(point.maxEstimated1Rm) : point.maxEstimated1Rm,
              }))}
              formatValue={(value) => `${Math.round(value)} ${c.weightUnit}`}
            />
            <Text className="text-[13px] text-ink-muted">
              {c.points.length} {c.points.length === 1 ? 'sesión' : 'sesiones'} · mejor peso{' '}
              {weightDisplay(Math.max(...c.points.map((p) => p.maxWeightKg)), c.weightUnit)}{' '}
              {c.weightUnit}
            </Text>
          </View>
        )}
      </BottomSheet>
    </View>
  );
}
