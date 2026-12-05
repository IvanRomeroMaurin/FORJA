import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Minus,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react-native';
import { WEEKDAY_OPTIONS, getWeekdayAbbr, getWeekdayLabel } from '@/shared/lib/weekdays';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { ListRow } from '@/shared/ui/ListRow';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { StatusText } from '@/shared/ui/StatusText';
import { TextField } from '@/shared/ui/TextField';
import { type UnderlineTabItem, UnderlineTabs } from '@/shared/ui/UnderlineTabs';
import { UI_COLORS } from '@/shared/ui/tokens';
import { useRoutineDetailController } from '../hooks/useRoutineDetailController';

const MUSCLE_LABEL: Record<string, string> = {
  PECHO: 'Pecho',
  ESPALDA: 'Espalda',
  HOMBROS: 'Hombros',
  BICEPS: 'Bíceps',
  TRICEPS: 'Tríceps',
  CUADRICEPS: 'Cuádriceps',
  ISQUIOTIBIALES: 'Isquiotibiales',
  GLUTEOS: 'Glúteos',
  PANTORRILLAS: 'Pantorrillas',
  CORE: 'Core',
  CUERPO_COMPLETO: 'Cuerpo completo',
  CARDIO: 'Cardio',
};

interface RoutineDetailScreenProps {
  routineId: string;
}

export function RoutineDetailScreen({ routineId }: RoutineDetailScreenProps) {
  const {
    loading,
    routine,
    exerciseById,
    activeDayIndex,
    editing,
    draftName,
    draftDays,
    saving,
    errorMessage,
    pickerOpen,
    pickerSearch,
    filteredPickerExercises,
    goBack,
    setActiveDayIndex,
    setDraftName,
    setPickerOpen,
    setPickerSearch,
    startEditing,
    cancelEditing,
    adjustSets,
    adjustReps,
    adjustRest,
    moveExercise,
    removeExercise,
    addExerciseToActiveDay,
    addDay,
    updateDayName,
    toggleDayWeekday,
    saveChanges,
    cloneTemplate,
    activate,
    confirmArchive,
    startDayWorkout,
  } = useRoutineDetailController(routineId);

  if (loading) {
    return (
      <View className="flex-1 bg-canvas">
        <ScreenHeader title="Rutina" onBack={goBack} />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={UI_COLORS.accent} size="large" />
        </View>
      </View>
    );
  }

  if (!routine) {
    return (
      <View className="flex-1 bg-canvas">
        <ScreenHeader title="Rutina" onBack={goBack} />
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-[15px] text-ink-muted">No se encontró la rutina.</Text>
        </View>
      </View>
    );
  }

  const daysSource = editing ? draftDays : routine.days;
  const safeDayIndex = Math.min(activeDayIndex, Math.max(0, daysSource.length - 1));
  const currentDay = daysSource[safeDayIndex];

  const dayTabs: UnderlineTabItem<string>[] = daysSource.map((day, idx) => {
    const abbr = getWeekdayAbbr(day.scheduledWeekday);
    return {
      key: String(idx),
      label: abbr ? `Día ${idx + 1} · ${abbr}` : `Día ${idx + 1}`,
      count: day.exercises.length,
    };
  });

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader
        title={editing ? 'Editar rutina' : routine.name}
        subtitle={
          routine.isTemplate
            ? 'Plantilla prearmada'
            : routine.isActive
              ? 'Rutina activa'
              : 'Rutina propia'
        }
        onBack={editing ? cancelEditing : goBack}
        rightAction={
          !routine.isTemplate && !editing ? (
            <Pressable
              onPress={startEditing}
              className="min-h-[44px] flex-row items-center gap-1.5 px-2"
              accessibilityRole="button"
            >
              <Pencil size={16} color={UI_COLORS.ink} strokeWidth={1.75} />
              <Text className="text-[14px] font-medium text-ink">Editar</Text>
            </Pressable>
          ) : editing ? (
            <Pressable
              onPress={() => void saveChanges()}
              disabled={saving}
              className="min-h-[44px] items-center justify-center rounded-xl bg-accent px-3.5"
              accessibilityRole="button"
            >
              <Text className="text-[14px] font-semibold text-accent-ink">
                {saving ? 'Guardando...' : 'Guardar'}
              </Text>
            </Pressable>
          ) : undefined
        }
      />

      {editing ? (
        <View className="gap-3 mx-4 mb-3 rounded-2xl bg-surface px-4 py-3">
          <TextField label="Nombre" value={draftName} onChangeText={setDraftName} />
          {errorMessage ? <Text className="text-[13px] text-[#F87171]">{errorMessage}</Text> : null}
        </View>
      ) : (
        <View className="flex-row items-center justify-between gap-3 mx-4 mb-3 rounded-2xl bg-surface px-4 py-3">
          {routine.isTemplate ? (
            <View className="flex-1">
              <PrimaryButton
                label="Clonar a mis rutinas"
                onPress={() => void cloneTemplate()}
                size="sm"
              />
            </View>
          ) : (
            <>
              <View className="flex-1">
                {routine.isActive ? (
                  <StatusText label="Rutina activa en Hoy" tone="active" />
                ) : (
                  <PrimaryButton label="Activar rutina" onPress={() => void activate()} size="sm" />
                )}
              </View>
              <View className="w-28">
                <PrimaryButton
                  label="Archivar"
                  onPress={confirmArchive}
                  variant="dangerSoft"
                  size="sm"
                />
              </View>
            </>
          )}
        </View>
      )}

      <View className="flex-row items-center">
        <View className="flex-1">
          <UnderlineTabs
            items={dayTabs}
            activeKey={String(safeDayIndex)}
            onChange={(key) => setActiveDayIndex(Number(key))}
            scrollable
          />
        </View>
        {editing && draftDays.length < 7 ? (
          <Pressable
            onPress={addDay}
            className="min-h-[44px] items-center justify-center border-b border-line px-3"
            accessibilityRole="button"
            accessibilityLabel="Agregar día"
          >
            <Plus size={18} color={UI_COLORS.accent} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {currentDay ? (
          <>
            <View className="mx-4 mb-3 rounded-2xl bg-surface px-4 py-3">
              {editing ? (
                <View className="gap-3">
                  <TextField
                    label="Título del día"
                    value={currentDay.name}
                    onChangeText={(text) => updateDayName(safeDayIndex, text)}
                  />
                  <View className="gap-2">
                    <View className="flex-row items-center justify-between">
                      <Text className="text-[13px] font-medium text-ink-muted">
                        Día de la semana (opcional)
                      </Text>
                      {currentDay.scheduledWeekday ? (
                        <Text className="text-[12px] font-semibold text-accent">
                          {getWeekdayLabel(currentDay.scheduledWeekday)}
                        </Text>
                      ) : (
                        <Text className="text-[12px] text-ink-subtle">Sin día fijo</Text>
                      )}
                    </View>
                    <View className="flex-row justify-between gap-1.5">
                      {WEEKDAY_OPTIONS.map((option) => {
                        const selected = currentDay.scheduledWeekday === option.value;
                        return (
                          <Pressable
                            key={option.value}
                            accessibilityRole="button"
                            accessibilityLabel={option.label}
                            accessibilityState={{ selected }}
                            onPress={() => toggleDayWeekday(safeDayIndex, option.value)}
                            className={`h-10 flex-1 items-center justify-center rounded-xl border ${
                              selected ? 'border-accent bg-accent' : 'border-line bg-canvas'
                            }`}
                          >
                            <Text
                              className={`text-[13px] font-bold ${
                                selected ? 'text-accent-ink' : 'text-ink-muted'
                              }`}
                            >
                              {option.short}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </View>
              ) : (
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="flex-1 text-[15px] font-semibold text-ink">
                    {currentDay.name}
                  </Text>
                  <View className="flex-row items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1">
                    <Calendar
                      size={12}
                      color={currentDay.scheduledWeekday ? UI_COLORS.accent : UI_COLORS.inkSubtle}
                      strokeWidth={2}
                    />
                    <Text
                      className={`text-[12px] font-medium ${
                        currentDay.scheduledWeekday ? 'text-accent' : 'text-ink-muted'
                      }`}
                    >
                      {getWeekdayLabel(currentDay.scheduledWeekday) ?? 'Rotación libre'}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {currentDay.exercises.map((item, exIdx) => {
              const info = exerciseById.get(item.exerciseId);
              const exerciseName = info?.name ?? 'Ejercicio';
              const repsLabel =
                item.targetRepsMin === item.targetRepsMax
                  ? `${item.targetRepsMin}`
                  : `${item.targetRepsMin}–${item.targetRepsMax}`;

              if (!editing) {
                return (
                  <ListRow
                    key={item.id}
                    title={exerciseName}
                    subtitle={
                      item.notes ??
                      (info
                        ? (MUSCLE_LABEL[info.primaryMuscleGroup] ?? info.primaryMuscleGroup)
                        : undefined)
                    }
                    rightText={`${item.targetSets} × ${repsLabel}`}
                    rightSlot={
                      <Text
                        style={{ fontVariant: ['tabular-nums'] }}
                        className="text-[12px] text-ink-muted"
                      >
                        {item.restSeconds}s
                      </Text>
                    }
                  />
                );
              }

              return (
                <View key={item.id} className="gap-3 mx-4 mb-3 rounded-2xl bg-surface px-4 py-4">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="flex-1 text-[15px] font-medium text-ink">{exerciseName}</Text>
                    <View className="flex-row items-center gap-1">
                      <Pressable
                        onPress={() => moveExercise(safeDayIndex, exIdx, -1)}
                        className="h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface"
                        accessibilityLabel="Subir ejercicio"
                      >
                        <ArrowUp size={14} color={UI_COLORS.inkMuted} strokeWidth={1.75} />
                      </Pressable>
                      <Pressable
                        onPress={() => moveExercise(safeDayIndex, exIdx, 1)}
                        className="h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface"
                        accessibilityLabel="Bajar ejercicio"
                      >
                        <ArrowDown size={14} color={UI_COLORS.inkMuted} strokeWidth={1.75} />
                      </Pressable>
                      <Pressable
                        onPress={() => removeExercise(safeDayIndex, exIdx)}
                        className="h-9 w-9 items-center justify-center rounded-lg border border-[#7F1D1D]"
                        accessibilityLabel="Quitar ejercicio"
                      >
                        <Trash2 size={14} color={UI_COLORS.danger} strokeWidth={1.75} />
                      </Pressable>
                    </View>
                  </View>

                  <View className="flex-row items-center justify-between">
                    <Text className="text-[13px] text-ink-muted">Series</Text>
                    <View className="flex-row items-center gap-2">
                      <Pressable
                        onPress={() => adjustSets(safeDayIndex, exIdx, -1)}
                        className="h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface"
                      >
                        <Minus size={14} color={UI_COLORS.ink} strokeWidth={1.75} />
                      </Pressable>
                      <Text
                        style={{ fontVariant: ['tabular-nums'] }}
                        className="w-10 text-center text-[15px] font-semibold text-ink"
                      >
                        {item.targetSets}
                      </Text>
                      <Pressable
                        onPress={() => adjustSets(safeDayIndex, exIdx, 1)}
                        className="h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface"
                      >
                        <Plus size={14} color={UI_COLORS.ink} strokeWidth={1.75} />
                      </Pressable>
                    </View>
                  </View>

                  <View className="flex-row items-center justify-between">
                    <Text className="text-[13px] text-ink-muted">Repeticiones</Text>
                    <View className="flex-row items-center gap-2">
                      <Pressable
                        onPress={() => adjustReps(safeDayIndex, exIdx, 'min', -1)}
                        className="h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface"
                      >
                        <Minus size={14} color={UI_COLORS.ink} strokeWidth={1.75} />
                      </Pressable>
                      <Text
                        style={{ fontVariant: ['tabular-nums'] }}
                        className="w-16 text-center text-[14px] font-semibold text-ink"
                      >
                        {repsLabel}
                      </Text>
                      <Pressable
                        onPress={() => adjustReps(safeDayIndex, exIdx, 'max', 1)}
                        className="h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface"
                      >
                        <Plus size={14} color={UI_COLORS.ink} strokeWidth={1.75} />
                      </Pressable>
                    </View>
                  </View>

                  <View className="flex-row items-center justify-between">
                    <Text className="text-[13px] text-ink-muted">Descanso</Text>
                    <View className="flex-row items-center gap-2">
                      <Pressable
                        onPress={() => adjustRest(safeDayIndex, exIdx, -15)}
                        className="h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface"
                      >
                        <Minus size={14} color={UI_COLORS.ink} strokeWidth={1.75} />
                      </Pressable>
                      <Text
                        style={{ fontVariant: ['tabular-nums'] }}
                        className="w-14 text-center text-[14px] font-semibold text-ink"
                      >
                        {item.restSeconds} s
                      </Text>
                      <Pressable
                        onPress={() => adjustRest(safeDayIndex, exIdx, 15)}
                        className="h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface"
                      >
                        <Plus size={14} color={UI_COLORS.ink} strokeWidth={1.75} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}

            {editing ? (
              <View className="px-4 pt-4">
                <PrimaryButton
                  label="Agregar ejercicio al día"
                  onPress={() => setPickerOpen(true)}
                  variant="secondary"
                />
              </View>
            ) : !routine.isTemplate ? (
              <View className="px-4 pt-5">
                <PrimaryButton
                  label="Entrenar este día"
                  onPress={() => startDayWorkout(currentDay.id)}
                />
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      <BottomSheet
        visible={pickerOpen}
        title="Elegir ejercicio"
        onClose={() => setPickerOpen(false)}
      >
        <View className="min-h-[44px] flex-row items-center gap-2 rounded-xl border border-line bg-canvas px-3">
          <Search size={16} color={UI_COLORS.inkSubtle} strokeWidth={1.75} />
          <TextInput
            value={pickerSearch}
            onChangeText={setPickerSearch}
            placeholder="Buscar ejercicio"
            placeholderTextColor={UI_COLORS.inkSubtle}
            selectionColor={UI_COLORS.accent}
            className="flex-1 py-2 text-[15px] text-ink"
          />
        </View>
        <View className="-mx-4">
          {filteredPickerExercises.slice(0, 30).map((item) => (
            <ListRow
              key={item.id}
              title={item.name}
              subtitle={MUSCLE_LABEL[item.primaryMuscleGroup] ?? item.primaryMuscleGroup}
              onPress={() => addExerciseToActiveDay(item.id)}
            />
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}
