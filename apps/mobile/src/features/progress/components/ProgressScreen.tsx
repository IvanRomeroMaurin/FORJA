import { ScrollView, Text, View } from 'react-native';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { ListRow } from '@/shared/ui/ListRow';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { UnderlineTabs } from '@/shared/ui/UnderlineTabs';
import { useProgressController } from '../hooks/useProgressController';
import { CARDIO_LABEL, distanceDisplay, durationLabel, shortDate, weightDisplay } from './display';

function Bar({ ratio }: { ratio: number }) {
  return (
    <View className="h-1.5 flex-1 bg-line">
      <View
        className="h-1.5 bg-accent"
        style={{ width: `${Math.max(2, Math.round(ratio * 100))}%` }}
      />
    </View>
  );
}

export function ProgressScreen() {
  const c = useProgressController();
  const maxVolume = Math.max(1, ...c.volumeSeries.map((p) => p.volumeKg));
  const maxOneRm = Math.max(1, ...c.points.map((p) => p.maxEstimated1Rm));

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader title="Progreso" onBack={c.goBack} />
      <UnderlineTabs
        items={[
          { key: 'strength', label: 'Fuerza' },
          { key: 'volume', label: 'Volumen' },
          { key: 'cardio', label: 'Cardio' },
        ]}
        activeKey={c.tab}
        onChange={c.setTab}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {c.tab === 'strength' ? (
          c.exercises.length === 0 ? (
            <Text className="px-4 pt-6 text-[14px] text-ink-muted">
              Todavía no hay récords. Se arman solos al completar series que no sean de
              calentamiento.
            </Text>
          ) : (
            c.exercises.map((exercise) => (
              <ListRow
                key={exercise.exerciseId}
                title={exercise.name}
                subtitle={`1RM est. ${weightDisplay(exercise.bestEstimated1Rm, c.weightUnit)} ${c.weightUnit}`}
                rightText={`${weightDisplay(exercise.bestWeightKg, c.weightUnit)} ${c.weightUnit}`}
                showChevron
                onPress={() => c.selectExercise(exercise)}
              />
            ))
          )
        ) : null}

        {c.tab === 'volume' ? (
          <View className="gap-3 px-4 pt-4">
            <Text className="text-[13px] text-ink-muted">
              Volumen efectivo por semana, sin calentamiento.
            </Text>
            {[...c.volumeSeries].reverse().map((point) => (
              <View key={point.weekStart} className="gap-1">
                <View className="flex-row justify-between">
                  <Text className="text-[13px] text-ink-muted">{shortDate(point.weekStart)}</Text>
                  <Text style={{ fontVariant: ['tabular-nums'] }} className="text-[13px] text-ink">
                    {weightDisplay(point.volumeKg, c.weightUnit)} {c.weightUnit} · {point.sessions}{' '}
                    ses.
                  </Text>
                </View>
                <Bar ratio={point.volumeKg / maxVolume} />
              </View>
            ))}
          </View>
        ) : null}

        {c.tab === 'cardio' ? (
          c.cardioTotals.length === 0 ? (
            <Text className="px-4 pt-6 text-[14px] text-ink-muted">
              Todavía no registraste cardio.
            </Text>
          ) : (
            c.cardioTotals.map((total) => (
              <ListRow
                key={total.discipline}
                title={CARDIO_LABEL[total.discipline]}
                subtitle={`${total.sessions} ${total.sessions === 1 ? 'sesión' : 'sesiones'} · ${durationLabel(total.durationSeconds)}`}
                rightText={
                  total.distanceKm > 0
                    ? `${distanceDisplay(total.distanceKm, c.distanceUnit)} ${c.distanceUnit}`
                    : undefined
                }
              />
            ))
          )
        ) : null}
      </ScrollView>

      <BottomSheet
        visible={c.openExercise !== null}
        title={c.openExercise?.name ?? ''}
        onClose={() => c.selectExercise(null)}
      >
        <View className="gap-3">
          {c.points.length === 0 ? (
            <Text className="text-[14px] text-ink-muted">Sin sesiones registradas.</Text>
          ) : (
            [...c.points].reverse().map((point) => (
              <View key={point.workoutSessionId} className="gap-1">
                <View className="flex-row justify-between">
                  <Text className="text-[13px] text-ink-muted">{shortDate(point.dateKey)}</Text>
                  <Text style={{ fontVariant: ['tabular-nums'] }} className="text-[13px] text-ink">
                    {weightDisplay(point.maxWeightKg, c.weightUnit)} {c.weightUnit} · 1RM{' '}
                    {weightDisplay(point.maxEstimated1Rm, c.weightUnit)}
                  </Text>
                </View>
                <Bar ratio={point.maxEstimated1Rm / maxOneRm} />
              </View>
            ))
          )}
        </View>
      </BottomSheet>
    </View>
  );
}
