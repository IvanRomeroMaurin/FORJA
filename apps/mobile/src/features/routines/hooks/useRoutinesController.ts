import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CreateRoutineRequestSchema,
  DEFAULT_EXERCISES_CATALOG,
  ROUTINE_DEFAULT_REST_SECONDS,
} from '@forja/domain';
import { useAuthStore } from '@/features/auth';
import {
  type LocalRoutineRecord,
  activateRoutineOffline,
  archiveRoutineOffline,
  createRoutineOffline,
  listRoutinesLocal,
  seedDefaultRoutineTemplatesOffline,
} from '../data/routines.local';
import { syncRoutinesWithServer } from '../data/routines.remote';

export function useRoutinesController() {
  const userId = useAuthStore((state) => state.user?.id ?? '');
  const [routines, setRoutines] = useState<LocalRoutineRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDayName, setNewDayName] = useState('Día 1: Entrenamiento A');
  const [formError, setFormError] = useState<string | null>(null);

  const loadLocal = useCallback(async () => {
    if (!userId) {
      return;
    }
    setLoading(true);
    try {
      await seedDefaultRoutineTemplatesOffline();
      const rows = await listRoutinesLocal(userId);
      setRoutines(rows);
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
      await syncRoutinesWithServer();
      const rows = await listRoutinesLocal(userId);
      setRoutines(rows);
    } catch {
      // Offline: las rutinas siguen disponibles en SQLite.
    } finally {
      setSyncing(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadLocal().then(() => syncNow());
  }, [loadLocal, syncNow]);

  const activeRoutine = useMemo(
    () => routines.find((item) => !item.isTemplate && item.isActive) ?? null,
    [routines],
  );
  const userRoutines = useMemo(() => routines.filter((item) => !item.isTemplate), [routines]);
  const templates = useMemo(() => routines.filter((item) => item.isTemplate), [routines]);

  const cloneTemplate = async (template: LocalRoutineRecord) => {
    if (!userId) {
      return;
    }
    await createRoutineOffline(userId, {
      name: `${template.name} (Personal)`,
      description: template.description,
      setActive: activeRoutine === null,
      days: template.days.map((day) => ({
        name: day.name,
        orderIndex: day.orderIndex,
        exercises: day.exercises.map((exercise) => ({
          exerciseId: exercise.exerciseId,
          orderIndex: exercise.orderIndex,
          targetSets: exercise.targetSets,
          targetRepsMin: exercise.targetRepsMin,
          targetRepsMax: exercise.targetRepsMax,
          restSeconds: exercise.restSeconds,
          notes: exercise.notes,
        })),
      })),
    });

    await loadLocal();
    void syncNow();
  };

  const createQuickRoutine = async () => {
    if (!userId) {
      return;
    }
    setFormError(null);
    const starterExercise = DEFAULT_EXERCISES_CATALOG[0];
    if (!starterExercise) {
      return;
    }

    const parsed = CreateRoutineRequestSchema.safeParse({
      name: newName,
      description: null,
      setActive: activeRoutine === null,
      days: [
        {
          name: newDayName,
          orderIndex: 0,
          exercises: [
            {
              exerciseId: starterExercise.id,
              orderIndex: 0,
              targetSets: 3,
              targetRepsMin: 8,
              targetRepsMax: 12,
              restSeconds: ROUTINE_DEFAULT_REST_SECONDS,
            },
          ],
        },
      ],
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Revisá los datos de la rutina.');
      return;
    }

    await createRoutineOffline(userId, parsed.data);
    setNewName('');
    setShowCreateForm(false);
    await loadLocal();
    void syncNow();
  };

  const activateRoutine = async (routineId: string) => {
    if (!userId) {
      return;
    }
    await activateRoutineOffline(userId, routineId);
    await loadLocal();
    void syncNow();
  };

  const archiveRoutine = async (routineId: string) => {
    await archiveRoutineOffline(routineId);
    await loadLocal();
    void syncNow();
  };

  return {
    loading,
    syncing,
    activeRoutine,
    userRoutines,
    templates,
    showCreateForm,
    newName,
    newDayName,
    formError,
    setShowCreateForm,
    setNewName,
    setNewDayName,
    cloneTemplate,
    createQuickRoutine,
    activateRoutine,
    archiveRoutine,
    syncNow,
  };
}
