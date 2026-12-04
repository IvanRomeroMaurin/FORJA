import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  CreateRoutineRequestSchema,
  DEFAULT_EXERCISES_CATALOG,
  ROUTINE_DEFAULT_REST_SECONDS,
} from '@forja/domain';
import { useAuthStore } from '@/features/auth';
import {
  type LocalRoutineRecord,
  createRoutineOffline,
  listRoutinesLocal,
  seedDefaultRoutineTemplatesOffline,
} from '../data/routines.local';
import { syncRoutinesWithServer } from '../data/routines.remote';

export type RoutinesTab = 'mine' | 'templates';

export function useRoutinesController() {
  const router = useRouter();
  const userId = useAuthStore((state) => state.user?.id ?? '');
  const [routines, setRoutines] = useState<LocalRoutineRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState<RoutinesTab>('mine');

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDayName, setNewDayName] = useState('Día 1: Entrenamiento A');
  const [formError, setFormError] = useState<string | null>(null);

  const loadLocal = useCallback(async () => {
    if (!userId) {
      return;
    }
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
      // Offline: continúa operando desde SQLite.
    } finally {
      setSyncing(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void loadLocal();
    }, [loadLocal]),
  );

  useEffect(() => {
    void loadLocal().then(() => syncNow());
  }, [loadLocal, syncNow]);

  const activeRoutine = useMemo(
    () => routines.find((item) => !item.isTemplate && item.isActive) ?? null,
    [routines],
  );
  const userRoutines = useMemo(() => routines.filter((item) => !item.isTemplate), [routines]);
  const templates = useMemo(() => routines.filter((item) => item.isTemplate), [routines]);

  const openRoutine = (routineId: string) => {
    router.push({ pathname: '/routine/[id]', params: { id: routineId } });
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

    const created = await createRoutineOffline(userId, parsed.data);
    setNewName('');
    setCreateOpen(false);
    setActiveTab('mine');
    await loadLocal();
    void syncNow();
    openRoutine(created.id);
  };

  return {
    openExercises: () => router.push('/exercises'),
    loading,
    syncing,
    activeTab,
    userRoutines,
    templates,
    createOpen,
    newName,
    newDayName,
    formError,
    setActiveTab,
    setCreateOpen,
    setNewName,
    setNewDayName,
    openRoutine,
    createQuickRoutine,
    syncNow,
  };
}
