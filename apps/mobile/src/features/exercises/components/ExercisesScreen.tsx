import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import {
  EQUIPMENT_TYPES,
  EXERCISE_TYPES,
  type EquipmentType,
  type ExerciseType,
  MUSCLE_GROUPS,
  type MuscleGroup,
} from '@forja/domain';
import { type ChipOption, OptionChipGroup } from '@/shared/ui/OptionChipGroup';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { TextField } from '@/shared/ui/TextField';
import { useExercisesController } from '../hooks/useExercisesController';

const TYPE_OPTIONS: readonly ChipOption<ExerciseType>[] = EXERCISE_TYPES.map((value) => ({
  value,
  label: value === 'COMPUESTO' ? 'Compuesto' : 'Aislamiento',
}));

const EQUIPMENT_OPTIONS: readonly ChipOption<EquipmentType>[] = EQUIPMENT_TYPES.slice(0, 5).map(
  (value) => ({
    value,
    label: value.replace('_', ' '),
  }),
);

function formatLabel(value: string): string {
  return value.replace(/_/g, ' ');
}

export function ExercisesScreen() {
  const {
    loading,
    syncing,
    exercises,
    pendingSyncCount,
    search,
    muscleGroup,
    exerciseType,
    showCreateForm,
    customName,
    customPrimaryMuscle,
    customType,
    customEquipment,
    customDescription,
    formError,
    setSearch,
    setMuscleGroup,
    setExerciseType,
    setShowCreateForm,
    setCustomName,
    setCustomPrimaryMuscle,
    setCustomType,
    setCustomEquipment,
    setCustomDescription,
    createCustom,
    archiveCustom,
    syncNow,
  } = useExercisesController();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950">
        <ActivityIndicator color="#34d399" size="large" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-950 px-5 pt-12">
      <View className="mb-4 flex-row items-center justify-between">
        <View>
          <Text className="text-2xl font-bold text-white">Biblioteca de ejercicios</Text>
          <Text className="text-xs text-slate-400">
            {exercises.length} visibles ·{' '}
            {pendingSyncCount > 0 ? `${pendingSyncCount} pendiente(s) de sync` : 'Offline listo'}
          </Text>
        </View>
        <Pressable
          onPress={() => void syncNow()}
          className="min-h-[44px] items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-3"
          accessibilityRole="button"
        >
          <Text className="text-xs font-semibold text-emerald-400">
            {syncing ? 'Sincronizando...' : 'Sincronizar'}
          </Text>
        </Pressable>
      </View>

      <TextField
        label="Buscar ejercicio"
        value={search}
        onChangeText={setSearch}
        placeholder="Ej. Press banca, sentadilla, bíceps..."
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="my-3 max-h-12"
        contentContainerStyle={{ gap: 8, alignItems: 'center' }}
      >
        <Pressable
          onPress={() => setMuscleGroup(undefined)}
          className={`rounded-full border px-3 py-2 ${
            !muscleGroup ? 'border-emerald-400 bg-emerald-500/20' : 'border-slate-700 bg-slate-900'
          }`}
        >
          <Text className="text-xs font-semibold text-white">Todos</Text>
        </Pressable>
        {MUSCLE_GROUPS.map((group) => (
          <Pressable
            key={group}
            onPress={() => setMuscleGroup(muscleGroup === group ? undefined : group)}
            className={`rounded-full border px-3 py-2 ${
              muscleGroup === group
                ? 'border-emerald-400 bg-emerald-500/20'
                : 'border-slate-700 bg-slate-900'
            }`}
          >
            <Text className="text-xs font-semibold text-white">{formatLabel(group)}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View className="mb-3 flex-row gap-2">
        {EXERCISE_TYPES.map((type) => (
          <Pressable
            key={type}
            onPress={() => setExerciseType(exerciseType === type ? undefined : type)}
            className={`min-h-[40px] flex-1 items-center justify-center rounded-xl border ${
              exerciseType === type
                ? 'border-emerald-400 bg-emerald-500/20'
                : 'border-slate-800 bg-slate-900'
            }`}
          >
            <Text className="text-xs font-semibold text-slate-200">{formatLabel(type)}</Text>
          </Pressable>
        ))}
      </View>

      {showCreateForm ? (
        <ScrollView className="mb-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <View className="gap-3">
            <Text className="text-base font-semibold text-white">Nuevo ejercicio propio</Text>
            <TextField
              label="Nombre"
              value={customName}
              onChangeText={setCustomName}
              placeholder="Ej. Remo en máquina Hammer"
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {MUSCLE_GROUPS.map((group: MuscleGroup) => (
                <Pressable
                  key={group}
                  onPress={() => setCustomPrimaryMuscle(group)}
                  className={`rounded-lg border px-3 py-2 ${
                    customPrimaryMuscle === group
                      ? 'border-emerald-400 bg-emerald-500/20'
                      : 'border-slate-700 bg-slate-950'
                  }`}
                >
                  <Text className="text-xs text-white">{formatLabel(group)}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <OptionChipGroup
              label="Tipo"
              options={TYPE_OPTIONS}
              selectedValue={customType}
              onSelect={setCustomType}
            />
            <OptionChipGroup
              label="Equipamiento"
              options={EQUIPMENT_OPTIONS}
              selectedValue={customEquipment}
              onSelect={setCustomEquipment}
            />
            <TextField
              label="Descripción (opcional)"
              value={customDescription}
              onChangeText={setCustomDescription}
              placeholder="Notas breves de ejecución"
            />
            {formError ? <Text className="text-xs text-rose-400">{formError}</Text> : null}
            <View className="flex-row gap-2">
              <View className="flex-1">
                <PrimaryButton
                  label="Cancelar"
                  onPress={() => setShowCreateForm(false)}
                  variant="secondary"
                />
              </View>
              <View className="flex-1">
                <PrimaryButton label="Guardar" onPress={() => void createCustom()} />
              </View>
            </View>
          </View>
        </ScrollView>
      ) : (
        <View className="mb-3">
          <PrimaryButton
            label="+ Crear ejercicio personalizado"
            onPress={() => setShowCreateForm(true)}
            variant="secondary"
          />
        </View>
      )}

      <FlatList
        data={exercises}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ gap: 10, paddingBottom: 32 }}
        ListEmptyComponent={
          <Text className="mt-8 text-center text-sm text-slate-400">
            No encontramos ejercicios con esos filtros.
          </Text>
        }
        renderItem={({ item }) => (
          <View className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <View className="flex-row items-start justify-between gap-2">
              <View className="flex-1">
                <Text className="text-base font-semibold text-white">{item.name}</Text>
                <Text className="mt-1 text-xs text-emerald-400">
                  {formatLabel(item.primaryMuscleGroup)} · {formatLabel(item.exerciseType)} ·{' '}
                  {formatLabel(item.equipment)}
                </Text>
              </View>
              {item.userId ? (
                <Pressable
                  onPress={() => void archiveCustom(item.id)}
                  className="rounded-lg border border-rose-500/40 px-2.5 py-1.5"
                >
                  <Text className="text-xs text-rose-300">Archivar</Text>
                </Pressable>
              ) : null}
            </View>
            {item.description ? (
              <Text className="mt-2 text-xs text-slate-400">{item.description}</Text>
            ) : null}
          </View>
        )}
      />
    </View>
  );
}
