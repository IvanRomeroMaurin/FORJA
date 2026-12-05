import { Pressable, ScrollView, Text, View } from 'react-native';
import { Calendar, Play } from 'lucide-react-native';
import { CardioHomeSection, StepsTodayCard } from '@/features/activity';
import { DailySummaryCard, RecentActivity, StreakWeekSection } from '@/features/progress';
import { getWeekdayLabel } from '@/shared/lib/weekdays';
import { ListRow } from '@/shared/ui/ListRow';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { StatusText } from '@/shared/ui/StatusText';
import { UI_COLORS } from '@/shared/ui/tokens';
import { useHomeController } from '../hooks/useHomeController';

export function HomeScreen() {
  const {
    todayLabel,
    activeRoutine,
    nextRoutineDay,
    inProgressWorkout,
    resumeLiveWorkout,
    startRoutineDayWorkout,
    startFreeWorkout,
    openRoutineDetail,
    openRoutinesTab,
  } = useHomeController();

  const nextDayBadge = nextRoutineDay
    ? nextRoutineDay.reason === 'SCHEDULED_TODAY'
      ? 'Programado para hoy'
      : nextRoutineDay.completedToday
        ? 'Siguiente en tu rotación'
        : nextRoutineDay.reason === 'NEXT_IN_ROTATION'
          ? 'Te toca hoy · Siguiente'
          : 'Te toca hoy · Empezar'
    : null;
  const otherRoutineDays =
    activeRoutine && nextRoutineDay
      ? activeRoutine.days.filter((day) => day.id !== nextRoutineDay.day.id)
      : (activeRoutine?.days ?? []);

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader title="Hoy" subtitle={todayLabel} />

      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {inProgressWorkout ? (
          <Pressable
            onPress={resumeLiveWorkout}
            className="mx-4 mb-1 flex-row items-center justify-between rounded-2xl bg-surface px-4 py-4 active:opacity-70"
            accessibilityRole="button"
          >
            <View className="flex-1 pr-3">
              <StatusText label="Entrenamiento en curso" tone="active" />
              <Text className="mt-1 text-[17px] font-bold text-ink">{inProgressWorkout.title}</Text>
            </View>
            <View className="flex-row items-center gap-1.5 rounded-full bg-accent px-4 py-2.5">
              <Play size={14} color={UI_COLORS.accentInk} strokeWidth={2.5} />
              <Text className="text-[14px] font-bold text-accent-ink">Retomar</Text>
            </View>
          </Pressable>
        ) : null}
        <CardioHomeSection />
        <DailySummaryCard />

        <StepsTodayCard />
        <StreakWeekSection />

        <SectionHeader
          title="Entrenar hoy"
          actionLabel={activeRoutine ? 'Ver rutina' : undefined}
          onAction={activeRoutine ? () => openRoutineDetail(activeRoutine.id) : undefined}
        />
        {activeRoutine ? (
          <>
            {nextRoutineDay ? (
              <Pressable
                onPress={() =>
                  inProgressWorkout
                    ? openRoutineDetail(activeRoutine.id)
                    : startRoutineDayWorkout(activeRoutine.id, nextRoutineDay.day.id)
                }
                className="mx-4 mb-2 rounded-2xl border border-accent/40 bg-surface p-4 active:opacity-80"
                accessibilityRole="button"
              >
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1">
                    <View className="flex-row items-center gap-1.5">
                      <Calendar size={13} color={UI_COLORS.accent} strokeWidth={2.2} />
                      <Text className="text-[12px] font-bold uppercase tracking-wider text-accent">
                        {nextDayBadge}
                      </Text>
                    </View>
                    <Text className="mt-1 text-[18px] font-bold text-ink">
                      {nextRoutineDay.day.name}
                    </Text>
                    <Text className="mt-0.5 text-[13px] text-ink-muted">
                      {activeRoutine.name} · {nextRoutineDay.day.exercises.length} ejercicios
                      {nextRoutineDay.day.scheduledWeekday
                        ? ` · ${getWeekdayLabel(nextRoutineDay.day.scheduledWeekday)}`
                        : ''}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5 rounded-full bg-accent px-4 py-2.5">
                    <Play size={14} color={UI_COLORS.accentInk} strokeWidth={2.5} />
                    <Text className="text-[14px] font-bold text-accent-ink">
                      {inProgressWorkout ? 'Ver' : 'Entrenar'}
                    </Text>
                  </View>
                </View>
              </Pressable>
            ) : null}

            {otherRoutineDays.map((day) => {
              const weekdayLabel = getWeekdayLabel(day.scheduledWeekday);
              return (
                <ListRow
                  key={day.id}
                  title={day.name}
                  subtitle={`${weekdayLabel ? `${weekdayLabel} · ` : ''}${day.exercises.length} ejercicios`}
                  rightText={inProgressWorkout ? 'Ver' : 'Entrenar'}
                  showChevron
                  onPress={() =>
                    inProgressWorkout
                      ? openRoutineDetail(activeRoutine.id)
                      : startRoutineDayWorkout(activeRoutine.id, day.id)
                  }
                />
              );
            })}
          </>
        ) : (
          <View className="gap-3 px-4">
            <Text className="text-[14px] text-ink-muted">
              Elegí una plantilla o empezá un entrenamiento libre.
            </Text>
            <PrimaryButton
              label={inProgressWorkout ? 'Retomar sesión' : 'Entrenamiento libre'}
              onPress={inProgressWorkout ? resumeLiveWorkout : startFreeWorkout}
            />
            <PrimaryButton label="Elegir rutina" onPress={openRoutinesTab} variant="secondary" />
          </View>
        )}

        <RecentActivity />
      </ScrollView>
    </View>
  );
}
