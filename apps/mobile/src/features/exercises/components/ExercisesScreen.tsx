import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { Plus, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react-native';
import {
  EQUIPMENT_TYPES,
  EXERCISE_TYPES,
  type EquipmentType,
  type ExerciseType,
  MUSCLE_GROUPS,
  type MuscleGroup,
} from '@forja/domain';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { ListRow } from '@/shared/ui/ListRow';
import { PrimaryButton } from '@/shared/ui/PrimaryButton';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/SegmentedControl';
import { StatusText } from '@/shared/ui/StatusText';
import { TextField } from '@/shared/ui/TextField';
import { UI_COLORS } from '@/shared/ui/tokens';
import { useExercisesController } from '../hooks/useExercisesController';

const MUSCLE_LABELS: Record<MuscleGroup, string> = {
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

const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  BARRA: 'Barra',
  MANCUERNAS: 'Mancuernas',
  MAQUINA: 'Máquina',
  POLEA: 'Polea',
  PESO_CORPORAL: 'Peso corporal',
  KETTLEBELL: 'Kettlebell',
  BANDA: 'Banda',
  OTRO: 'Otro',
};

const TYPE_OPTIONS: readonly SegmentedOption<ExerciseType>[] = [
  { value: 'COMPUESTO', label: 'Compuesto' },
  { value: 'AISLAMIENTO', label: 'Aislamiento' },
];

export function ExercisesScreen({ onBack }: { onBack?: () => void }) {
  const {
    loading,
    syncing,
    exercises,
    activeFiltersCount,
    pendingSyncCount,
    search,
    muscleGroup,
    exerciseType,
    equipment,
    filtersOpen,
    selectedExercise,
    createOpen,
    customName,
    customPrimaryMuscle,
    customType,
    customEquipment,
    customDescription,
    formError,
    setSearch,
    setMuscleGroup,
    setExerciseType,
    setEquipment,
    setFiltersOpen,
    setSelectedExercise,
    setCreateOpen,
    setCustomName,
    setCustomPrimaryMuscle,
    setCustomType,
    setCustomEquipment,
    setCustomDescription,
    clearFilters,
    createCustom,
    confirmArchiveCustom,
    syncNow,
  } = useExercisesController();

  if (loading) {
    return (
      <View className="flex-1 bg-canvas">
        <ScreenHeader title="Ejercicios" onBack={onBack} />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={UI_COLORS.accent} size="large" />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-canvas">
      <ScreenHeader
        onBack={onBack}
        title="Ejercicios"
        subtitle={`${exercises.length} en biblioteca`}
        rightAction={
          <View className="flex-row items-center gap-1">
            <Pressable
              onPress={() => void syncNow()}
              className="h-11 w-11 items-center justify-center"
              accessibilityRole="button"
              accessibilityLabel="Sincronizar ejercicios"
            >
              <RefreshCw
                size={18}
                color={syncing ? UI_COLORS.accent : UI_COLORS.inkMuted}
                strokeWidth={1.75}
              />
            </Pressable>
            <Pressable
              onPress={() => setCreateOpen(true)}
              className="min-h-[44px] flex-row items-center gap-1 rounded-xl bg-accent px-3"
              accessibilityRole="button"
              accessibilityLabel="Nuevo ejercicio"
            >
              <Plus size={16} color={UI_COLORS.accentInk} strokeWidth={2.25} />
              <Text className="text-[13px] font-semibold text-accent-ink">Nuevo</Text>
            </Pressable>
          </View>
        }
      />

      <View className="flex-row items-center gap-2 mx-4 mb-3 rounded-2xl bg-surface px-4 py-2.5">
        <View className="min-h-[44px] flex-1 flex-row items-center gap-2 rounded-xl border border-line bg-surface px-3">
          <Search size={16} color={UI_COLORS.inkSubtle} strokeWidth={1.75} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar por nombre"
            placeholderTextColor={UI_COLORS.inkSubtle}
            selectionColor={UI_COLORS.accent}
            className="flex-1 py-2 text-[15px] text-ink"
          />
          {search.length > 0 ? (
            <Pressable
              onPress={() => setSearch('')}
              className="h-8 w-8 items-center justify-center"
              accessibilityLabel="Limpiar búsqueda"
            >
              <X size={15} color={UI_COLORS.inkMuted} strokeWidth={1.75} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={() => setFiltersOpen(true)}
          className={`min-h-[44px] flex-row items-center gap-1.5 rounded-xl border px-3 ${
            activeFiltersCount > 0 ? 'border-accent bg-surface-pressed' : 'border-line bg-surface'
          }`}
          accessibilityRole="button"
        >
          <SlidersHorizontal
            size={15}
            color={activeFiltersCount > 0 ? UI_COLORS.accent : UI_COLORS.inkMuted}
            strokeWidth={1.75}
          />
          <Text
            className={`text-[13px] font-medium ${
              activeFiltersCount > 0 ? 'text-accent' : 'text-ink'
            }`}
          >
            Filtros{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
          </Text>
        </Pressable>
      </View>

      {pendingSyncCount > 0 ? (
        <View className="mx-4 mb-3 rounded-2xl bg-surface px-4 py-2">
          <StatusText
            label={`${pendingSyncCount} cambio(s) pendiente(s) de sincronización`}
            tone="pending"
          />
        </View>
      ) : null}

      <FlatList
        data={exercises}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View className="items-center gap-3 px-6 py-12">
            <Text className="text-center text-[15px] text-ink-muted">
              No hay ejercicios que coincidan con los filtros actuales.
            </Text>
            {activeFiltersCount > 0 || search.length > 0 ? (
              <View className="w-44">
                <PrimaryButton
                  label="Limpiar filtros"
                  onPress={() => {
                    setSearch('');
                    clearFilters();
                  }}
                  variant="secondary"
                  size="sm"
                />
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <ListRow
            title={item.name}
            subtitle={`${MUSCLE_LABELS[item.primaryMuscleGroup]} — ${EQUIPMENT_LABELS[item.equipment]}`}
            rightSlot={
              item.userId ? (
                <StatusText
                  label={item.syncStatus === 'PENDING' ? 'Pendiente' : 'Propio'}
                  tone={item.syncStatus === 'PENDING' ? 'pending' : 'active'}
                />
              ) : undefined
            }
            showChevron
            onPress={() => setSelectedExercise(item)}
          />
        )}
      />

      <BottomSheet visible={filtersOpen} title="Filtros" onClose={() => setFiltersOpen(false)}>
        <View className="gap-2">
          <Text className="text-[13px] font-medium text-ink-muted">Grupo muscular</Text>
          <View className="flex-row flex-wrap gap-2">
            {MUSCLE_GROUPS.map((group) => {
              const selected = muscleGroup === group;
              return (
                <Pressable
                  key={group}
                  onPress={() => setMuscleGroup(selected ? undefined : group)}
                  className={`min-h-[40px] justify-center rounded-xl border px-3 ${
                    selected ? 'border-accent bg-surface-pressed' : 'border-line bg-canvas'
                  }`}
                >
                  <Text
                    className={`text-[13px] ${
                      selected ? 'font-semibold text-accent' : 'text-ink-muted'
                    }`}
                  >
                    {MUSCLE_LABELS[group]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-[13px] font-medium text-ink-muted">Tipo</Text>
          <View className="flex-row gap-2">
            {EXERCISE_TYPES.map((type) => {
              const selected = exerciseType === type;
              return (
                <Pressable
                  key={type}
                  onPress={() => setExerciseType(selected ? undefined : type)}
                  className={`min-h-[44px] flex-1 items-center justify-center rounded-xl border ${
                    selected ? 'border-accent bg-surface-pressed' : 'border-line bg-canvas'
                  }`}
                >
                  <Text
                    className={`text-[14px] ${
                      selected ? 'font-semibold text-accent' : 'text-ink-muted'
                    }`}
                  >
                    {type === 'COMPUESTO' ? 'Compuesto' : 'Aislamiento'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-[13px] font-medium text-ink-muted">Equipamiento</Text>
          <View className="flex-row flex-wrap gap-2">
            {EQUIPMENT_TYPES.map((item) => {
              const selected = equipment === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setEquipment(selected ? undefined : item)}
                  className={`min-h-[40px] justify-center rounded-xl border px-3 ${
                    selected ? 'border-accent bg-surface-pressed' : 'border-line bg-canvas'
                  }`}
                >
                  <Text
                    className={`text-[13px] ${
                      selected ? 'font-semibold text-accent' : 'text-ink-muted'
                    }`}
                  >
                    {EQUIPMENT_LABELS[item]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="flex-row gap-2.5 pt-2">
          <View className="flex-1">
            <PrimaryButton label="Limpiar" onPress={clearFilters} variant="secondary" />
          </View>
          <View className="flex-1">
            <PrimaryButton label="Ver resultados" onPress={() => setFiltersOpen(false)} />
          </View>
        </View>
      </BottomSheet>

      <BottomSheet
        visible={selectedExercise !== null}
        title={selectedExercise?.name ?? 'Detalle'}
        onClose={() => setSelectedExercise(null)}
      >
        {selectedExercise ? (
          <View className="gap-4">
            <View className="gap-2 border-b border-line pb-4">
              <View className="flex-row justify-between">
                <Text className="text-[13px] text-ink-muted">Músculo principal</Text>
                <Text className="text-[14px] font-medium text-ink">
                  {MUSCLE_LABELS[selectedExercise.primaryMuscleGroup]}
                </Text>
              </View>
              {selectedExercise.secondaryMuscleGroups.length > 0 ? (
                <View className="flex-row justify-between gap-4">
                  <Text className="text-[13px] text-ink-muted">Secundarios</Text>
                  <Text className="flex-1 text-right text-[14px] text-ink">
                    {selectedExercise.secondaryMuscleGroups
                      .map((group) => MUSCLE_LABELS[group])
                      .join(', ')}
                  </Text>
                </View>
              ) : null}
              <View className="flex-row justify-between">
                <Text className="text-[13px] text-ink-muted">Tipo</Text>
                <Text className="text-[14px] text-ink">
                  {selectedExercise.exerciseType === 'COMPUESTO' ? 'Compuesto' : 'Aislamiento'}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-[13px] text-ink-muted">Equipamiento</Text>
                <Text className="text-[14px] text-ink">
                  {EQUIPMENT_LABELS[selectedExercise.equipment]}
                </Text>
              </View>
            </View>

            <View className="gap-1.5">
              <Text className="text-[13px] font-medium text-ink-muted">Ejecución</Text>
              <Text className="text-[14px] leading-5 text-ink">
                {selectedExercise.description ?? 'Sin notas técnicas cargadas.'}
              </Text>
            </View>

            {selectedExercise.userId ? (
              <View className="pt-2">
                <PrimaryButton
                  label="Archivar ejercicio"
                  onPress={() => confirmArchiveCustom(selectedExercise)}
                  variant="dangerSoft"
                />
              </View>
            ) : null}
          </View>
        ) : null}
      </BottomSheet>

      <BottomSheet
        visible={createOpen}
        title="Nuevo ejercicio propio"
        onClose={() => setCreateOpen(false)}
      >
        <TextField
          label="Nombre"
          value={customName}
          onChangeText={setCustomName}
          placeholder="Ej. Remo unilateral en máquina"
        />

        <View className="gap-2">
          <Text className="text-[13px] font-medium text-ink-muted">Músculo principal</Text>
          <View className="flex-row flex-wrap gap-2">
            {MUSCLE_GROUPS.map((group) => {
              const selected = customPrimaryMuscle === group;
              return (
                <Pressable
                  key={group}
                  onPress={() => setCustomPrimaryMuscle(group)}
                  className={`min-h-[40px] justify-center rounded-xl border px-3 ${
                    selected ? 'border-accent bg-surface-pressed' : 'border-line bg-canvas'
                  }`}
                >
                  <Text
                    className={`text-[13px] ${
                      selected ? 'font-semibold text-accent' : 'text-ink-muted'
                    }`}
                  >
                    {MUSCLE_LABELS[group]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <SegmentedControl
          label="Tipo"
          options={TYPE_OPTIONS}
          selectedValue={customType}
          onSelect={setCustomType}
        />

        <View className="gap-2">
          <Text className="text-[13px] font-medium text-ink-muted">Equipamiento</Text>
          <View className="flex-row flex-wrap gap-2">
            {EQUIPMENT_TYPES.map((item) => {
              const selected = customEquipment === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setCustomEquipment(item)}
                  className={`min-h-[40px] justify-center rounded-xl border px-3 ${
                    selected ? 'border-accent bg-surface-pressed' : 'border-line bg-canvas'
                  }`}
                >
                  <Text
                    className={`text-[13px] ${
                      selected ? 'font-semibold text-accent' : 'text-ink-muted'
                    }`}
                  >
                    {EQUIPMENT_LABELS[item]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <TextField
          label="Notas técnicas (opcional)"
          value={customDescription}
          onChangeText={setCustomDescription}
          placeholder="Indicaciones de postura o recorrido"
          multiline
        />

        {formError ? <Text className="text-[13px] text-[#F87171]">{formError}</Text> : null}

        <PrimaryButton label="Guardar ejercicio" onPress={() => void createCustom()} />
      </BottomSheet>
    </View>
  );
}
