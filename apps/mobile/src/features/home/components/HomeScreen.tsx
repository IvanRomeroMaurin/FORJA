import { Pressable, ScrollView, Text, View } from 'react-native';
import { Play } from 'lucide-react-native';
import { kgToLb } from '@forja/domain';
import { CardioHomeSection, StepsTodayCard } from '@/features/activity';
import { StreakWeekSection } from '@/features/progress';
import { ListRow } from '@/shared/ui/ListRow';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { StatStrip } from '@/shared/ui/StatStrip';
import { StatusText } from '@/shared/ui/StatusText';
import { UI_COLORS } from '@/shared/ui/tokens';
import { useHomeController } from '../hooks/useHomeController';

export function HomeScreen() {
  const {
    todayLabel,
    currentWeightDisplay,
    weightUnit,
    dailyStepGoal,
    weeklyWorkoutDaysGoal,
    activeRoutine,
    inProgressWorkout,
    recentWorkouts,
    resumeLiveWorkout,
    startRoutineDayWorkout,
    startFreeWorkout,
    openWorkoutDetail,
    openRoutineDetail,
    openRoutinesTab,
    openExercisesTab,
    openProfileTab,
  } = useHomeController();

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader title="Hoy" subtitle={todayLabel} />

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {inProgressWorkout ? (
          <Pressable
            onPress={resumeLiveWorkout}
            className="flex-row items-center justify-between border-b border-line border-l-2 border-l-accent bg-surface px-4 py-3.5"
            accessibilityRole="button"
          >
            <View className="flex-1 pr-3">
              <StatusText label="Entrenamiento en curso" tone="active" />
              <Text className="mt-1 text-[16px] font-semibold text-ink">
                {inProgressWorkout.title}
              </Text>
              <Text className="mt-0.5 text-[13px] text-ink-muted">
                Tocá para retomar donde dejaste
              </Text>
            </View>
            <View className="flex-row items-center gap-1.5 rounded-md bg-accent px-3 py-2">
              <Play size={14} color={UI_COLORS.accentInk} strokeWidth={2.25} />
              <Text className="text-[13px] font-semibold text-accent-ink">Retomar</Text>
            </View>
          </Pressable>
        ) : null}

        <StatStrip
          items={[
            { label: 'Peso actual', value: currentWeightDisplay, unit: weightUnit },
            { label: 'Meta pasos', value: dailyStepGoal.toLocaleString('es-AR') },
            { label: 'Objetivo', value: String(weeklyWorkoutDaysGoal), unit: 'días/sem' },
          ]}
        />

        <StreakWeekSection />

        <StepsTodayCard />

        <View className="border-b border-line pt-5 pb-3">
          <View className="flex-row items-center justify-between px-4 pb-2">
            <Text className="text-[15px] font-semibold text-ink">Entrenar hoy</Text>
            {activeRoutine ? <StatusText label={activeRoutine.name} tone="active" /> : null}
          </View>

          {activeRoutine ? (
            <>
              {activeRoutine.days.map((day) => (
                <ListRow
                  key={day.id}
                  title={day.name}
                  subtitle={`${day.exercises.length} ejercicios`}
                  rightText={inProgressWorkout ? 'Ver' : 'Entrenar'}
                  showChevron
                  onPress={() =>
                    inProgressWorkout
                      ? openRoutineDetail(activeRoutine.id)
                      : startRoutineDayWorkout(activeRoutine.id, day.id)
                  }
                />
              ))}
              <View className="flex-row gap-2 px-4 pt-3">
                <View className="flex-1">
                  <PrimaryButton
                    label={inProgressWorkout ? 'Retomar sesión' : 'Entrenamiento libre'}
                    onPress={inProgressWorkout ? resumeLiveWorkout : startFreeWorkout}
                    variant={inProgressWorkout ? 'primary' : 'secondary'}
                    size="sm"
                  />
                </View>
                <View className="flex-1">
                  <PrimaryButton
                    label="Ver rutina"
                    onPress={() => openRoutineDetail(activeRoutine.id)}
                    variant="ghost"
                    size="sm"
                  />
                </View>
              </View>
            </>
          ) : (
            <View className="gap-3 px-4 pt-1 pb-2">
              <Text className="text-[14px] text-ink-muted">
                Elegí una plantilla o arrancá un entrenamiento libre ahora mismo.
              </Text>
              <View className="flex-row gap-2">
                <View className="flex-1">
                  <PrimaryButton
                    label={inProgressWorkout ? 'Retomar sesión' : 'Entrenamiento libre'}
                    onPress={inProgressWorkout ? resumeLiveWorkout : startFreeWorkout}
                    size="sm"
                  />
                </View>
                <View className="flex-1">
                  <PrimaryButton
                    label="Elegir rutina"
                    onPress={openRoutinesTab}
                    variant="secondary"
                    size="sm"
                  />
                </View>
              </View>
            </View>
          )}
        </View>

        <CardioHomeSection />

        {recentWorkouts.length > 0 ? (
          <View className="border-b border-line pt-5 pb-2">
            <Text className="px-4 pb-2 text-[15px] font-semibold text-ink">Sesiones recientes</Text>
            {recentWorkouts.map((session) => {
              const vol =
                weightUnit === 'lb'
                  ? Math.round(kgToLb(session.totalEffectiveVolumeKg)).toLocaleString('es-AR')
                  : Math.round(session.totalEffectiveVolumeKg).toLocaleString('es-AR');
              const dateText = session.finishedAt
                ? new Date(session.finishedAt).toLocaleDateString('es-AR', {
                    day: 'numeric',
                    month: 'short',
                  })
                : '';
              return (
                <ListRow
                  key={session.id}
                  title={session.title}
                  subtitle={`${dateText} · ${session.durationMinutes} min · ${vol} ${weightUnit}`}
                  rightSlot={
                    session.syncStatus === 'PENDING' ? (
                      <StatusText label="Local" tone="pending" />
                    ) : undefined
                  }
                  showChevron
                  onPress={() => openWorkoutDetail(session.id)}
                />
              );
            })}
          </View>
        ) : null}

        <View className="pt-4">
          <Text className="px-4 pb-1 text-[13px] font-medium text-ink-muted">Accesos rápidos</Text>
          <ListRow
            title="Biblioteca de ejercicios"
            subtitle="Catálogo offline y ejercicios propios"
            showChevron
            onPress={openExercisesTab}
          />
          <ListRow
            title="Registrar peso corporal"
            subtitle="Actualizar historial y preferencias"
            showChevron
            onPress={openProfileTab}
          />
        </View>
      </ScrollView>
    </View>
  );
}
