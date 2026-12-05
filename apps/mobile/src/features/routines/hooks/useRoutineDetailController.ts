import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ROUTINE_DEFAULT_REST_SECONDS,
  ROUTINE_MAX_DAYS,
  ROUTINE_MAX_REPS,
  ROUTINE_MAX_REST_SECONDS,
  ROUTINE_MAX_TARGET_SETS,
  ROUTINE_MIN_REPS,
  ROUTINE_MIN_REST_SECONDS,
  ROUTINE_MIN_TARGET_SETS,
  filterExercises,
  generateUuidV7,
} from '@forja/domain';
import { useAuthStore } from '@/features/auth';
import { type LocalExerciseRecord, listExercisesLocal } from '@/features/exercises';
import {
  type LocalRoutineRecord,
  activateRoutineOffline,
  archiveRoutineOffline,
  createRoutineOffline,
  getRoutineByIdLocal,
  updateRoutineOffline,
} from '../data/routines.local';
import { syncRoutinesWithServer } from '../data/routines.remote';

interface EditableExercise {
  id: string;
  exerciseId: string;
  targetSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  restSeconds: number;
  notes: string | null;
}

interface EditableDay {
  id: string;
  name: string;
  scheduledWeekday: number | null;
  exercises: EditableExercise[];
}

export function useRoutineDetailController(routineId: string) {
  const router = useRouter();
  const userId = useAuthStore((state) => state.user?.id ?? '');

  const [routine, setRoutine] = useState<LocalRoutineRecord | null>(null);
  const [exercisesCatalog, setExercisesCatalog] = useState<LocalExerciseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeDayIndex, setActiveDayIndex] = useState(0);

  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftDays, setDraftDays] = useState<EditableDay[]>([]);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  const loadData = useCallback(async () => {
    if (!routineId || !userId) {
      return;
    }
    setLoading(true);
    try {
      const [found, catalog] = await Promise.all([
        getRoutineByIdLocal(routineId),
        listExercisesLocal(userId),
      ]);
      setRoutine(found);
      setExercisesCatalog(catalog);
    } finally {
      setLoading(false);
    }
  }, [routineId, userId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const exerciseById = useMemo(
    () => new Map(exercisesCatalog.map((item) => [item.id, item])),
    [exercisesCatalog],
  );

  const filteredPickerExercises = useMemo(
    () => filterExercises(exercisesCatalog, { search: pickerSearch }),
    [exercisesCatalog, pickerSearch],
  );

  const startEditing = () => {
    if (!routine || routine.isTemplate) {
      return;
    }
    setDraftName(routine.name);
    setDraftDays(
      routine.days.map((day) => ({
        id: day.id,
        name: day.name,
        scheduledWeekday: day.scheduledWeekday,
        exercises: day.exercises.map((ex) => ({
          id: ex.id,
          exerciseId: ex.exerciseId,
          targetSets: ex.targetSets,
          targetRepsMin: ex.targetRepsMin,
          targetRepsMax: ex.targetRepsMax,
          restSeconds: ex.restSeconds,
          notes: ex.notes,
        })),
      })),
    );
    setErrorMessage(null);
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setErrorMessage(null);
  };

  const updateExerciseField = (
    dayIdx: number,
    exIdx: number,
    updater: (current: EditableExercise) => EditableExercise,
  ) => {
    setDraftDays((prev) =>
      prev.map((day, dI) =>
        dI !== dayIdx
          ? day
          : {
              ...day,
              exercises: day.exercises.map((ex, eI) => (eI !== exIdx ? ex : updater(ex))),
            },
      ),
    );
  };

  const adjustSets = (dayIdx: number, exIdx: number, delta: number) => {
    updateExerciseField(dayIdx, exIdx, (ex) => ({
      ...ex,
      targetSets: Math.min(
        ROUTINE_MAX_TARGET_SETS,
        Math.max(ROUTINE_MIN_TARGET_SETS, ex.targetSets + delta),
      ),
    }));
  };

  const adjustReps = (dayIdx: number, exIdx: number, bound: 'min' | 'max', delta: number) => {
    updateExerciseField(dayIdx, exIdx, (ex) => {
      if (bound === 'min') {
        const nextMin = Math.min(
          ROUTINE_MAX_REPS,
          Math.max(ROUTINE_MIN_REPS, ex.targetRepsMin + delta),
        );
        return {
          ...ex,
          targetRepsMin: nextMin,
          targetRepsMax: Math.max(ex.targetRepsMax, nextMin),
        };
      }
      const nextMax = Math.min(
        ROUTINE_MAX_REPS,
        Math.max(ex.targetRepsMin, ex.targetRepsMax + delta),
      );
      return { ...ex, targetRepsMax: nextMax };
    });
  };

  const adjustRest = (dayIdx: number, exIdx: number, delta: number) => {
    updateExerciseField(dayIdx, exIdx, (ex) => ({
      ...ex,
      restSeconds: Math.min(
        ROUTINE_MAX_REST_SECONDS,
        Math.max(ROUTINE_MIN_REST_SECONDS, ex.restSeconds + delta),
      ),
    }));
  };

  const moveExercise = (dayIdx: number, exIdx: number, direction: -1 | 1) => {
    setDraftDays((prev) =>
      prev.map((day, dI) => {
        if (dI !== dayIdx) {
          return day;
        }
        const targetIdx = exIdx + direction;
        if (targetIdx < 0 || targetIdx >= day.exercises.length) {
          return day;
        }
        const next = [...day.exercises];
        const current = next[exIdx];
        const swap = next[targetIdx];
        if (!current || !swap) {
          return day;
        }
        next[exIdx] = swap;
        next[targetIdx] = current;
        return { ...day, exercises: next };
      }),
    );
  };

  const removeExercise = (dayIdx: number, exIdx: number) => {
    setDraftDays((prev) =>
      prev.map((day, dI) =>
        dI !== dayIdx
          ? day
          : {
              ...day,
              exercises: day.exercises.filter((_, eI) => eI !== exIdx),
            },
      ),
    );
  };

  const addExerciseToActiveDay = (exerciseId: string) => {
    setDraftDays((prev) =>
      prev.map((day, dI) =>
        dI !== activeDayIndex
          ? day
          : {
              ...day,
              exercises: [
                ...day.exercises,
                {
                  id: generateUuidV7(),
                  exerciseId,
                  targetSets: 3,
                  targetRepsMin: 8,
                  targetRepsMax: 12,
                  restSeconds: ROUTINE_DEFAULT_REST_SECONDS,
                  notes: null,
                },
              ],
            },
      ),
    );
    setPickerOpen(false);
    setPickerSearch('');
  };

  const addDay = () => {
    if (draftDays.length >= ROUTINE_MAX_DAYS) {
      return;
    }
    const nextIndex = draftDays.length;
    setDraftDays((prev) => [
      ...prev,
      {
        id: generateUuidV7(),
        name: `Día ${nextIndex + 1}`,
        scheduledWeekday: null,
        exercises: [],
      },
    ]);
    setActiveDayIndex(nextIndex);
  };

  const updateDayName = (dayIdx: number, name: string) => {
    setDraftDays((prev) => prev.map((day, dI) => (dI !== dayIdx ? day : { ...day, name })));
  };

  const toggleDayWeekday = (dayIdx: number, weekday: number) => {
    setDraftDays((prev) => {
      const current = prev[dayIdx]?.scheduledWeekday ?? null;
      const nextValue = current === weekday ? null : weekday;
      return prev.map((day, dI) => {
        if (dI === dayIdx) {
          return { ...day, scheduledWeekday: nextValue };
        }
        // Evita asignar el mismo día de la semana a dos días distintos de la misma rutina.
        if (nextValue !== null && day.scheduledWeekday === nextValue) {
          return { ...day, scheduledWeekday: null };
        }
        return day;
      });
    });
  };

  const saveChanges = async () => {
    if (!routine) {
      return;
    }
    setErrorMessage(null);
    if (draftName.trim().length < 2) {
      setErrorMessage('El nombre de la rutina debe tener al menos 2 caracteres.');
      return;
    }
    if (draftDays.some((day) => day.exercises.length === 0)) {
      setErrorMessage('Cada día debe tener al menos un ejercicio antes de guardar.');
      return;
    }

    setSaving(true);
    try {
      await updateRoutineOffline(routine.id, {
        name: draftName.trim(),
        description: routine.description,
        days: draftDays.map((day, dayIndex) => ({
          id: day.id,
          name: day.name.trim() || `Día ${dayIndex + 1}`,
          orderIndex: dayIndex,
          scheduledWeekday: day.scheduledWeekday,
          exercises: day.exercises.map((ex, exIndex) => ({
            id: ex.id,
            exerciseId: ex.exerciseId,
            orderIndex: exIndex,
            targetSets: ex.targetSets,
            targetRepsMin: ex.targetRepsMin,
            targetRepsMax: ex.targetRepsMax,
            restSeconds: ex.restSeconds,
            notes: ex.notes,
          })),
        })),
      });
      setEditing(false);
      await loadData();
      void syncRoutinesWithServer().catch(() => undefined);
    } finally {
      setSaving(false);
    }
  };

  const cloneTemplate = async () => {
    if (!routine || !userId) {
      return;
    }
    const cloned = await createRoutineOffline(userId, {
      name: `${routine.name} (Personal)`,
      description: routine.description,
      setActive: true,
      days: routine.days.map((day) => ({
        name: day.name,
        orderIndex: day.orderIndex,
        scheduledWeekday: day.scheduledWeekday,
        exercises: day.exercises.map((ex) => ({
          exerciseId: ex.exerciseId,
          orderIndex: ex.orderIndex,
          targetSets: ex.targetSets,
          targetRepsMin: ex.targetRepsMin,
          targetRepsMax: ex.targetRepsMax,
          restSeconds: ex.restSeconds,
          notes: ex.notes,
        })),
      })),
    });
    void syncRoutinesWithServer().catch(() => undefined);
    router.replace({ pathname: '/routine/[id]', params: { id: cloned.id } });
  };

  const activate = async () => {
    if (!routine || !userId) {
      return;
    }
    await activateRoutineOffline(userId, routine.id);
    await loadData();
    void syncRoutinesWithServer().catch(() => undefined);
  };

  const confirmArchive = () => {
    if (!routine) {
      return;
    }
    Alert.alert('Archivar rutina', `Se ocultará "${routine.name}" de tus rutinas activas.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Archivar',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            await archiveRoutineOffline(routine.id);
            void syncRoutinesWithServer().catch(() => undefined);
            router.back();
          })();
        },
      },
    ]);
  };

  return {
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
    goBack: () => router.back(),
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
    startDayWorkout: (dayId: string) => {
      if (!routine) {
        return;
      }
      router.push({
        pathname: '/workout/live',
        params: { routineId: routine.id, routineDayId: dayId },
      });
    },
  };
}
