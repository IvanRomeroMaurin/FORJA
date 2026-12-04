import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import {
  CreateCustomExerciseRequestSchema,
  type EquipmentType,
  type ExerciseType,
  type MuscleGroup,
  filterExercises,
} from '@forja/domain';
import { useAuthStore } from '@/features/auth';
import {
  type LocalExerciseRecord,
  archiveCustomExerciseOffline,
  createCustomExerciseOffline,
  listExercisesLocal,
  seedDefaultExercisesOffline,
} from '../data/exercises.local';
import { syncExercisesWithServer } from '../data/exercises.remote';

export function useExercisesController() {
  const userId = useAuthStore((state) => state.user?.id ?? '');
  const [allExercises, setAllExercises] = useState<LocalExerciseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [search, setSearch] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup | undefined>(undefined);
  const [exerciseType, setExerciseType] = useState<ExerciseType | undefined>(undefined);
  const [equipment, setEquipment] = useState<EquipmentType | undefined>(undefined);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<LocalExerciseRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [customName, setCustomName] = useState('');
  const [customPrimaryMuscle, setCustomPrimaryMuscle] = useState<MuscleGroup>('PECHO');
  const [customType, setCustomType] = useState<ExerciseType>('COMPUESTO');
  const [customEquipment, setCustomEquipment] = useState<EquipmentType>('MANCUERNAS');
  const [customDescription, setCustomDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const loadLocal = useCallback(async () => {
    if (!userId) {
      return;
    }
    setLoading(true);
    try {
      await seedDefaultExercisesOffline();
      const rows = await listExercisesLocal(userId);
      setAllExercises(rows);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const syncNow = useCallback(async () => {
    if (!userId) {
      return;
    }
    setSyncing(true);
    try {
      await syncExercisesWithServer();
      const rows = await listExercisesLocal(userId);
      setAllExercises(rows);
    } catch {
      // Modo offline: continúa operando desde SQLite.
    } finally {
      setSyncing(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadLocal().then(() => syncNow());
  }, [loadLocal, syncNow]);

  const filteredExercises = useMemo(
    () =>
      filterExercises(allExercises, {
        search,
        muscleGroup,
        exerciseType,
        equipment,
      }),
    [allExercises, equipment, exerciseType, muscleGroup, search],
  );

  const activeFiltersCount = useMemo(
    () => [muscleGroup, exerciseType, equipment].filter(Boolean).length,
    [equipment, exerciseType, muscleGroup],
  );

  const pendingSyncCount = useMemo(
    () => allExercises.filter((item) => item.syncStatus === 'PENDING').length,
    [allExercises],
  );

  const clearFilters = () => {
    setMuscleGroup(undefined);
    setExerciseType(undefined);
    setEquipment(undefined);
  };

  const createCustom = async () => {
    if (!userId) {
      return;
    }
    setFormError(null);
    const parsed = CreateCustomExerciseRequestSchema.safeParse({
      name: customName,
      primaryMuscleGroup: customPrimaryMuscle,
      secondaryMuscleGroups: [],
      exerciseType: customType,
      equipment: customEquipment,
      description: customDescription.trim() || null,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Revisá los datos del ejercicio.');
      return;
    }

    await createCustomExerciseOffline(userId, parsed.data);
    setCustomName('');
    setCustomDescription('');
    setCreateOpen(false);
    await loadLocal();
    void syncNow();
  };

  const confirmArchiveCustom = (exercise: LocalExerciseRecord) => {
    Alert.alert(
      'Archivar ejercicio',
      `Se ocultará "${exercise.name}" de la biblioteca. Las sesiones previas conservan su historial.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Archivar',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              await archiveCustomExerciseOffline(exercise.id);
              setSelectedExercise(null);
              await loadLocal();
              void syncNow();
            })();
          },
        },
      ],
    );
  };

  return {
    loading,
    syncing,
    exercises: filteredExercises,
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
  };
}
