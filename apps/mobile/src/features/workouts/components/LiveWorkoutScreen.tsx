import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Check, Plus, RefreshCw, Search, Timer, Trash2, X } from 'lucide-react-native';
import { type SetType, kgToLb } from '@forja/domain';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { ListRow } from '@/shared/ui/ListRow';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { StatStrip } from '@/shared/ui/StatStrip';
import { TextField } from '@/shared/ui/TextField';
import { UI_COLORS } from '@/shared/ui/tokens';
import {
  type LiveWorkoutLaunchParams,
  useLiveWorkoutController,
} from '../hooks/useLiveWorkoutController';
import { WorkoutTimingFields } from './WorkoutTimingFields';

const SET_TYPE_BADGE: Record<SetType, { short: string; label: string; color: string }> = {
  EFECTIVA: {
    short: 'E',
    label: 'Efectiva',
    // Getter: a nivel de módulo UI_COLORS.ink quedaría congelado con el tema oscuro.
    get color() {
      return UI_COLORS.ink;
    },
  },
  CALENTAMIENTO: { short: 'C', label: 'Calent.', color: UI_COLORS.warn },
  FALLO: { short: 'F', label: 'Fallo', color: '#F87171' },
  DROPSET: { short: 'D', label: 'Drop', color: UI_COLORS.accent },
};

const MUSCLE_LABEL: Record<string, string> = {
  PECHO: 'Pecho',
  ESPALDA: 'Espalda',
  HOMBROS: 'Hombros',
  BICEPS: 'Bíceps',
  TRICEPS: 'Tríceps',
  ANTEBRAZOS: 'Antebrazos',
  ABDOMEN: 'Abdomen',
  CUADRICEPS: 'Cuádriceps',
  ISQUIOTIBIALES: 'Isquiotibiales',
  GLUTEOS: 'Glúteos',
  GEMELOS: 'Gemelos',
  CUERPO_COMPLETO: 'Cuerpo completo',
};

const RPE_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

interface SetNumericInputProps {
  value: string;
  placeholder: string;
  keyboardType: 'decimal-pad' | 'number-pad';
  className: string;
  onChangeNumeric: (raw: string) => void;
}

function SetNumericInput({
  value,
  placeholder,
  keyboardType,
  className,
  onChangeNumeric,
}: SetNumericInputProps) {
  const [text, setText] = useState(value);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(value);
    }
  }, [value, focused]);

  return (
    <TextInput
      value={text}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        setText(value);
      }}
      onChangeText={(raw) => {
        setText(raw);
        onChangeNumeric(raw);
      }}
      keyboardType={keyboardType}
      placeholder={placeholder}
      placeholderTextColor={UI_COLORS.inkSubtle}
      selectionColor={UI_COLORS.accent}
      style={{ fontVariant: ['tabular-nums'] }}
      className={className}
    />
  );
}

export function LiveWorkoutScreen(props: LiveWorkoutLaunchParams) {
  const {
    loading,
    isManual,
    session,
    activeRoutine,
    weightUnit,
    exerciseById,
    lastPerfMap,
    elapsedDisplay,
    durationMinutesDisplay,
    sessionDate,
    durationMinutesText,
    timingError,
    restSecondsRemaining,
    restDisplay,
    liveStats,
    pickerMode,
    pickerSearch,
    filteredPickerExercises,
    finishSheetOpen,
    rpe,
    notes,
    finishing,
    goBack,
    setPickerMode,
    setPickerSearch,
    openFinishSheet,
    setFinishSheetOpen,
    setSessionDate,
    setDurationMinutesText,
    loadRoutineDay,
    setRpe,
    setNotes,
    displayWeightValue,
    adjustRestTimer,
    skipRestTimer,
    updateSetField,
    toggleSetCompleted,
    cycleSetType,
    addSetToExercise,
    removeSetFromExercise,
    handleSelectExerciseFromPicker,
    removeExercise,
    confirmFinish,
    confirmDiscard,
  } = useLiveWorkoutController(props);

  if (loading || !session) {
    return (
      <View className="flex-1 bg-canvas">
        <ScreenHeader title="Entrenamiento" onBack={goBack} />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={UI_COLORS.accent} size="large" />
        </View>
      </View>
    );
  }

  const volumeDisplay =
    weightUnit === 'lb'
      ? Math.round(kgToLb(liveStats.effectiveVolumeKg)).toLocaleString('es-AR')
      : Math.round(liveStats.effectiveVolumeKg).toLocaleString('es-AR');

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader
        title={session.title}
        subtitle={
          isManual
            ? `Carga retroactiva · ${durationMinutesDisplay} min`
            : `En curso · ${elapsedDisplay}`
        }
        onBack={goBack}
        rightAction={
          <Pressable
            onPress={openFinishSheet}
            className="min-h-[40px] items-center justify-center rounded-xl bg-accent px-3.5"
            accessibilityRole="button"
          >
            <Text className="text-[14px] font-semibold text-accent-ink">Finalizar</Text>
          </Pressable>
        }
      />

      {restSecondsRemaining > 0 ? (
        <View className="mx-4 mb-1 flex-row items-center justify-between rounded-2xl bg-surface px-4 py-3">
          <View className="flex-row items-center gap-2">
            <Timer size={16} color={UI_COLORS.accent} strokeWidth={1.75} />
            <Text className="text-[13px] text-ink-muted">Descanso</Text>
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-[17px] font-semibold text-accent"
            >
              {restDisplay}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => adjustRestTimer(-15)}
              className="min-h-[34px] items-center justify-center rounded-lg bg-surface-pressed px-3"
            >
              <Text className="text-[12px] font-medium text-ink">−15s</Text>
            </Pressable>
            <Pressable
              onPress={() => adjustRestTimer(15)}
              className="min-h-[34px] items-center justify-center rounded-lg bg-surface-pressed px-3"
            >
              <Text className="text-[12px] font-medium text-ink">+15s</Text>
            </Pressable>
            <Pressable
              onPress={skipRestTimer}
              className="min-h-[34px] items-center justify-center rounded-lg bg-surface-pressed px-3"
            >
              <Text className="text-[12px] font-medium text-ink-muted">Saltar</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <StatStrip
        items={[
          {
            label: 'Series',
            value: `${liveStats.completedSets}/${liveStats.totalSets}`,
          },
          {
            label: 'Volumen efectivo',
            value: volumeDisplay,
            unit: weightUnit,
          },
          {
            label: isManual ? 'Duración' : 'Tiempo',
            value: isManual ? String(durationMinutesDisplay) : elapsedDisplay,
            unit: isManual ? 'min' : undefined,
          },
        ]}
      />

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 48 }}>
        {isManual ? (
          <View className="mx-4 mb-3 rounded-2xl bg-surface px-4 py-4">
            <WorkoutTimingFields
              dateKey={sessionDate}
              durationMinutesText={durationMinutesText}
              error={timingError}
              onChangeDate={setSessionDate}
              onChangeDuration={setDurationMinutesText}
            />
          </View>
        ) : null}

        {session.exercises.length === 0 ? (
          <View className="gap-3 px-5 py-6">
            <Text className="text-[15px] font-medium text-ink">
              {isManual ? 'Elegí qué entrenaste' : 'Sesión libre vacía'}
            </Text>
            <Text className="text-[14px] text-ink-muted">
              {isManual
                ? 'Cargá un día de tu rutina activa o agregá ejercicios del catálogo.'
                : 'Agregá ejercicios del catálogo para empezar a registrar series.'}
            </Text>
            {isManual && activeRoutine && activeRoutine.days.length > 0 ? (
              <View className="mt-1 gap-2">
                <Text className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
                  Tu rutina: {activeRoutine.name}
                </Text>
                <View className="-mx-5">
                  {activeRoutine.days.map((day) => (
                    <ListRow
                      key={day.id}
                      title={day.name}
                      subtitle={`${day.exercises.length} ejercicios`}
                      rightText="Cargar"
                      showChevron
                      onPress={() => void loadRoutineDay(activeRoutine.id, day.id)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        ) : (
          session.exercises.map((ex, exIdx) => {
            const info = exerciseById.get(ex.exerciseId);
            const lastPerf = lastPerfMap.get(ex.exerciseId);
            const lastSummary = lastPerf
              ? lastPerf.sets
                  .slice(0, 4)
                  .map((s) => {
                    const w = weightUnit === 'lb' ? kgToLb(s.weightKg) : s.weightKg;
                    return `${Math.round(w * 10) / 10}×${s.reps}`;
                  })
                  .join(' · ')
              : null;

            return (
              <View key={ex.id} className="mx-4 mb-3 rounded-2xl bg-surface pb-3 pt-4">
                <View className="flex-row items-start justify-between gap-2 px-4">
                  <View className="flex-1">
                    <Text className="text-[16px] font-semibold text-ink">
                      {info?.name ?? 'Ejercicio'}
                    </Text>
                    <Text className="mt-0.5 text-[12px] text-ink-muted">
                      {info
                        ? (MUSCLE_LABEL[info.primaryMuscleGroup] ?? info.primaryMuscleGroup)
                        : ''}
                      {` · Descanso ${ex.restSeconds}s`}
                    </Text>
                    {lastSummary ? (
                      <Text
                        style={{ fontVariant: ['tabular-nums'] }}
                        className="mt-1 text-[12px] text-ink-subtle"
                      >
                        Última vez: {lastSummary}
                      </Text>
                    ) : null}
                  </View>
                  <View className="flex-row items-center gap-1">
                    <Pressable
                      onPress={() => setPickerMode(exIdx)}
                      className="h-9 w-9 items-center justify-center rounded-full bg-surface-pressed"
                      accessibilityLabel="Reemplazar ejercicio"
                    >
                      <RefreshCw size={14} color={UI_COLORS.inkMuted} strokeWidth={1.75} />
                    </Pressable>
                    <Pressable
                      onPress={() => removeExercise(exIdx)}
                      className="h-9 w-9 items-center justify-center rounded-full bg-surface-pressed"
                      accessibilityLabel="Quitar ejercicio"
                    >
                      <X size={14} color={UI_COLORS.inkMuted} strokeWidth={1.75} />
                    </Pressable>
                  </View>
                </View>

                <View className="mt-3 flex-row items-center px-4 pb-1.5">
                  <Text className="w-16 text-[12px] text-ink-subtle">Serie</Text>
                  <Text className="flex-1 text-center text-[12px] text-ink-subtle">
                    Peso ({weightUnit})
                  </Text>
                  <Text className="w-20 text-center text-[12px] text-ink-subtle">Reps</Text>
                  <Text className="w-14 text-right text-[12px] text-ink-subtle">Lista</Text>
                </View>

                {ex.sets.map((set, setIdx) => {
                  const badge = SET_TYPE_BADGE[set.setType];
                  return (
                    <View
                      key={set.id}
                      className={`mx-2 mb-1 flex-row items-center gap-2 rounded-xl px-2 py-2 ${
                        set.completed ? 'bg-[#FF6B2C26]' : 'bg-surface-pressed'
                      }`}
                    >
                      <Pressable
                        onPress={() => cycleSetType(exIdx, setIdx)}
                        className="min-h-[40px] w-16 flex-row items-center gap-1.5"
                        accessibilityRole="button"
                        accessibilityLabel={`Cambiar tipo de serie (${badge.label})`}
                      >
                        <Text
                          style={{ fontVariant: ['tabular-nums'] }}
                          className="text-[14px] font-semibold text-ink-muted"
                        >
                          {set.setNumber}
                        </Text>
                        <Text
                          style={{ color: badge.color }}
                          className="rounded border border-line px-1.5 py-0.5 text-[11px] font-medium"
                        >
                          {badge.short}
                        </Text>
                      </Pressable>

                      <SetNumericInput
                        value={displayWeightValue(set.weightKg)}
                        onChangeNumeric={(val) => updateSetField(exIdx, setIdx, 'weight', val)}
                        keyboardType="decimal-pad"
                        placeholder="0"
                        className="min-h-[40px] flex-1 rounded-lg bg-canvas px-2 text-center text-[15px] font-medium text-ink"
                      />

                      <SetNumericInput
                        value={String(set.reps)}
                        onChangeNumeric={(val) => updateSetField(exIdx, setIdx, 'reps', val)}
                        keyboardType="number-pad"
                        placeholder="10"
                        className="min-h-[40px] w-20 rounded-lg bg-canvas px-2 text-center text-[15px] font-medium text-ink"
                      />

                      <View className="w-14 flex-row items-center justify-end gap-1">
                        {ex.sets.length > 1 && !set.completed ? (
                          <Pressable
                            onPress={() => removeSetFromExercise(exIdx, setIdx)}
                            className="h-9 w-7 items-center justify-center"
                            accessibilityLabel="Eliminar serie"
                          >
                            <Trash2 size={14} color={UI_COLORS.inkSubtle} strokeWidth={1.75} />
                          </Pressable>
                        ) : null}
                        <Pressable
                          onPress={() => toggleSetCompleted(exIdx, setIdx)}
                          className={`h-10 w-10 items-center justify-center rounded-xl border ${
                            set.completed
                              ? 'border-accent bg-accent'
                              : 'border-line-strong bg-canvas'
                          }`}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: set.completed }}
                        >
                          <Check
                            size={18}
                            color={set.completed ? UI_COLORS.accentInk : UI_COLORS.inkMuted}
                            strokeWidth={2.25}
                          />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}

                <Pressable
                  onPress={() => addSetToExercise(exIdx)}
                  className="mx-4 mt-2.5 min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-xl bg-surface-pressed"
                  accessibilityRole="button"
                >
                  <Plus size={15} color={UI_COLORS.ink} strokeWidth={1.75} />
                  <Text className="text-[13px] font-medium text-ink">Agregar serie</Text>
                </Pressable>
              </View>
            );
          })
        )}

        <View className="gap-3 px-4 pt-5">
          <PrimaryButton
            label="Agregar ejercicio"
            onPress={() => setPickerMode('add')}
            variant="secondary"
          />
          <PrimaryButton
            label="Descartar entrenamiento"
            onPress={confirmDiscard}
            variant="dangerSoft"
          />
        </View>
      </ScrollView>

      <BottomSheet
        visible={pickerMode !== null}
        title={pickerMode === 'add' ? 'Agregar ejercicio' : 'Reemplazar ejercicio'}
        onClose={() => {
          setPickerMode(null);
          setPickerSearch('');
        }}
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
              onPress={() => void handleSelectExerciseFromPicker(item.id)}
            />
          ))}
        </View>
      </BottomSheet>

      <BottomSheet
        visible={finishSheetOpen}
        title="Finalizar entrenamiento"
        onClose={() => setFinishSheetOpen(false)}
      >
        <View className="-mx-4">
          <StatStrip
            items={[
              { label: 'Duración', value: String(durationMinutesDisplay), unit: 'min' },
              { label: 'Volumen', value: volumeDisplay, unit: weightUnit },
              { label: 'Calorías', value: String(liveStats.estimatedKcal), unit: 'kcal' },
            ]}
          />
        </View>

        <WorkoutTimingFields
          dateKey={sessionDate}
          durationMinutesText={durationMinutesText}
          error={timingError}
          onChangeDate={setSessionDate}
          onChangeDuration={setDurationMinutesText}
        />

        <View className="gap-2">
          <Text className="text-[13px] font-medium text-ink-muted">
            Esfuerzo percibido (RPE, opcional)
          </Text>
          <View className="flex-row flex-wrap gap-1.5">
            {RPE_VALUES.map((val) => {
              const selected = rpe === val;
              return (
                <Pressable
                  key={val}
                  onPress={() => setRpe(selected ? null : val)}
                  className={`h-10 w-10 items-center justify-center rounded-xl border ${
                    selected ? 'border-accent bg-accent' : 'border-line bg-canvas'
                  }`}
                >
                  <Text
                    style={{ fontVariant: ['tabular-nums'] }}
                    className={`text-[14px] font-semibold ${
                      selected ? 'text-accent-ink' : 'text-ink'
                    }`}
                  >
                    {val}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <TextField
          label="Notas de la sesión (opcional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="Sensaciones, molestias, ajustes para la próxima"
          multiline
        />

        <PrimaryButton
          label={finishing ? 'Guardando...' : 'Guardar entrenamiento'}
          onPress={() => void confirmFinish()}
          loading={finishing}
        />
      </BottomSheet>
    </View>
  );
}
