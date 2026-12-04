import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Vibration } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  type SetType,
  calculateSessionEffectiveVolume,
  calculateStrengthCaloriesKcal,
  filterExercises,
  generateUuidV7,
  kgToLb,
  lbToKg,
} from '@forja/domain';
import { useAuthStore } from '@/features/auth';
import {
  type LocalExerciseRecord,
  listExercisesLocal,
  seedDefaultExercisesOffline,
} from '@/features/exercises';
import { profileRemote } from '@/features/profile';
import { getRoutineByIdLocal } from '@/features/routines';
import {
  type LocalLastPerformance,
  type LocalWorkoutSessionRecord,
  completeWorkoutSessionOffline,
  discardActiveWorkoutLocal,
  getActiveWorkoutSessionLocal,
  getLastPerformanceMapLocal,
  persistLiveWorkoutDraftLocal,
  startWorkoutSessionOffline,
} from '../data/workouts.local';
import { syncPendingWorkouts } from '../data/workouts.remote';

const SET_TYPE_CYCLE: readonly SetType[] = ['EFECTIVA', 'CALENTAMIENTO', 'FALLO', 'DROPSET'];

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

export interface LiveWorkoutLaunchParams {
  routineId?: string;
  routineDayId?: string;
}

export function useLiveWorkoutController(params: LiveWorkoutLaunchParams) {
  const router = useRouter();
  const userId = useAuthStore((state) => state.user?.id ?? '');

  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<LocalWorkoutSessionRecord | null>(null);
  const [catalog, setCatalog] = useState<LocalExerciseRecord[]>([]);
  const [lastPerfMap, setLastPerfMap] = useState<Map<string, LocalLastPerformance>>(new Map());

  const [nowMs, setNowMs] = useState(() => Date.now());
  const timerNotifiedRef = useRef<string | null>(null);

  const [pickerMode, setPickerMode] = useState<'add' | number | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  const [finishSheetOpen, setFinishSheetOpen] = useState(false);
  const [rpe, setRpe] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [finishing, setFinishing] = useState(false);

  const overviewQuery = useQuery({
    queryKey: ['profile', 'overview'],
    queryFn: () => profileRemote.getOverview(),
    enabled: userId.length > 0,
  });

  const weightUnit = overviewQuery.data?.preferences.weightUnit ?? 'kg';
  const currentBodyWeightKg = overviewQuery.data?.profile?.currentWeightKg ?? null;

  const exerciseById = useMemo(() => {
    const map = new Map<string, LocalExerciseRecord>();
    for (const ex of catalog) {
      map.set(ex.id, ex);
    }
    return map;
  }, [catalog]);

  const filteredPickerExercises = useMemo(
    () => filterExercises(catalog, { search: pickerSearch }),
    [catalog, pickerSearch],
  );

  const commitSession = useCallback((next: LocalWorkoutSessionRecord) => {
    setSession(next);
    void persistLiveWorkoutDraftLocal(next);
  }, []);

  useEffect(() => {
    if (!userId) {
      return;
    }

    let cancelled = false;
    void (async () => {
      setLoading(true);
      await seedDefaultExercisesOffline();
      const exercises = await listExercisesLocal(userId);
      if (cancelled) {
        return;
      }
      setCatalog(exercises);

      let active = await getActiveWorkoutSessionLocal(userId);

      if (!active) {
        let title = 'Entrenamiento libre';
        let initialExercises: Array<{
          exerciseId: string;
          restSeconds: number;
          targetSets: number;
          targetReps: number;
          notes?: string | null;
        }> = [];

        if (params.routineId && params.routineDayId) {
          const routine = await getRoutineByIdLocal(params.routineId);
          const day = routine?.days.find((d) => d.id === params.routineDayId);
          if (day) {
            title = day.name;
            initialExercises = day.exercises.map((item) => ({
              exerciseId: item.exerciseId,
              restSeconds: item.restSeconds,
              targetSets: item.targetSets,
              targetReps: item.targetRepsMin,
              notes: item.notes,
            }));
          }
        }

        active = await startWorkoutSessionOffline({
          userId,
          title,
          routineId: params.routineId ?? null,
          routineDayId: params.routineDayId ?? null,
          bodyWeightKgSnapshot: currentBodyWeightKg,
          initialExercises,
        });
      }

      if (cancelled) {
        return;
      }

      setSession(active);
      setRpe(active.rpe);
      setNotes(active.notes ?? '');

      const perf = await getLastPerformanceMapLocal(
        userId,
        active.exercises.map((e) => e.exerciseId),
      );
      if (!cancelled) {
        setLastPerfMap(perf);
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, params.routineId, params.routineDayId]);

  // Clock & timestamp-based rest timer tick (accurate after backgrounding)
  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const restSecondsRemaining = useMemo(() => {
    if (!session?.restTimerEndsAt) {
      return 0;
    }
    const endsAtMs = new Date(session.restTimerEndsAt).getTime();
    return Math.max(0, Math.ceil((endsAtMs - nowMs) / 1000));
  }, [session?.restTimerEndsAt, nowMs]);

  useEffect(() => {
    if (!session?.restTimerEndsAt) {
      timerNotifiedRef.current = null;
      return;
    }
    if (restSecondsRemaining === 0 && timerNotifiedRef.current !== session.restTimerEndsAt) {
      timerNotifiedRef.current = session.restTimerEndsAt;
      Vibration.vibrate([0, 220, 120, 220]);
      commitSession({
        ...session,
        restTimerEndsAt: null,
        restTimerDurationSeconds: null,
      });
    }
  }, [restSecondsRemaining, session, commitSession]);

  const elapsedSeconds = useMemo(() => {
    if (!session) {
      return 0;
    }
    return Math.max(0, Math.floor((nowMs - new Date(session.startedAt).getTime()) / 1000));
  }, [session, nowMs]);

  const liveStats = useMemo(() => {
    if (!session) {
      return { completedSets: 0, totalSets: 0, effectiveVolumeKg: 0, estimatedKcal: 0 };
    }
    const allSets = session.exercises.flatMap((ex) => ex.sets);
    const completedSets = allSets.filter((s) => s.completed).length;
    const effectiveVolumeKg = calculateSessionEffectiveVolume(allSets);
    const durationMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    const weight = currentBodyWeightKg ?? session.bodyWeightKgSnapshot;
    const estimatedKcal =
      weight && weight > 0
        ? calculateStrengthCaloriesKcal({ weightKg: weight, durationMinutes, rpe })
        : 0;
    return {
      completedSets,
      totalSets: allSets.length,
      effectiveVolumeKg,
      estimatedKcal,
    };
  }, [session, elapsedSeconds, currentBodyWeightKg, rpe]);

  const startRestTimer = useCallback(
    (seconds: number) => {
      if (!session) {
        return;
      }
      const clamped = Math.max(15, Math.min(600, seconds));
      const endsAt = new Date(Date.now() + clamped * 1000).toISOString();
      commitSession({
        ...session,
        restTimerEndsAt: endsAt,
        restTimerDurationSeconds: clamped,
      });
    },
    [session, commitSession],
  );

  const adjustRestTimer = useCallback(
    (deltaSeconds: number) => {
      if (!session?.restTimerEndsAt) {
        return;
      }
      const currentEndsMs = new Date(session.restTimerEndsAt).getTime();
      const nextEndsMs = Math.max(Date.now() + 5000, currentEndsMs + deltaSeconds * 1000);
      commitSession({
        ...session,
        restTimerEndsAt: new Date(nextEndsMs).toISOString(),
      });
    },
    [session, commitSession],
  );

  const skipRestTimer = useCallback(() => {
    if (!session) {
      return;
    }
    commitSession({
      ...session,
      restTimerEndsAt: null,
      restTimerDurationSeconds: null,
    });
  }, [session, commitSession]);

  const updateSetField = useCallback(
    (exerciseIdx: number, setIdx: number, field: 'weight' | 'reps', raw: string) => {
      if (!session) {
        return;
      }
      const normalized = raw.replace(',', '.');
      const parsed = Number(normalized);
      const safeNum = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;

      const exercises = session.exercises.map((ex, eIdx) => {
        if (eIdx !== exerciseIdx) {
          return ex;
        }
        return {
          ...ex,
          sets: ex.sets.map((s, sIdx) => {
            if (sIdx !== setIdx) {
              return s;
            }
            if (field === 'weight') {
              const weightKg = weightUnit === 'lb' ? lbToKg(safeNum) : safeNum;
              return { ...s, weightKg: Math.min(1000, Math.round(weightKg * 100) / 100) };
            }
            return { ...s, reps: Math.min(200, Math.max(1, Math.round(safeNum || 1))) };
          }),
        };
      });

      commitSession({ ...session, exercises });
    },
    [session, weightUnit, commitSession],
  );

  const toggleSetCompleted = useCallback(
    (exerciseIdx: number, setIdx: number) => {
      if (!session) {
        return;
      }
      let shouldStartRestFor: number | null = null;

      const exercises = session.exercises.map((ex, eIdx) => {
        if (eIdx !== exerciseIdx) {
          return ex;
        }
        return {
          ...ex,
          sets: ex.sets.map((s, sIdx) => {
            if (sIdx !== setIdx) {
              return s;
            }
            const nextCompleted = !s.completed;
            if (nextCompleted) {
              shouldStartRestFor = ex.restSeconds;
            }
            return {
              ...s,
              completed: nextCompleted,
              completedAt: nextCompleted ? new Date().toISOString() : null,
            };
          }),
        };
      });

      const restEndsAt =
        shouldStartRestFor !== null
          ? new Date(Date.now() + shouldStartRestFor * 1000).toISOString()
          : session.restTimerEndsAt;

      commitSession({
        ...session,
        exercises,
        restTimerEndsAt: restEndsAt,
        restTimerDurationSeconds: shouldStartRestFor ?? session.restTimerDurationSeconds,
      });
    },
    [session, commitSession],
  );

  const cycleSetType = useCallback(
    (exerciseIdx: number, setIdx: number) => {
      if (!session) {
        return;
      }
      const exercises = session.exercises.map((ex, eIdx) => {
        if (eIdx !== exerciseIdx) {
          return ex;
        }
        return {
          ...ex,
          sets: ex.sets.map((s, sIdx) => {
            if (sIdx !== setIdx) {
              return s;
            }
            const idx = SET_TYPE_CYCLE.indexOf(s.setType);
            const nextType = SET_TYPE_CYCLE[(idx + 1) % SET_TYPE_CYCLE.length] ?? 'EFECTIVA';
            return { ...s, setType: nextType };
          }),
        };
      });

      commitSession({ ...session, exercises });
    },
    [session, commitSession],
  );

  const addSetToExercise = useCallback(
    (exerciseIdx: number) => {
      if (!session) {
        return;
      }
      const exercises = session.exercises.map((ex, eIdx) => {
        if (eIdx !== exerciseIdx) {
          return ex;
        }
        const prev = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: generateUuidV7(),
              setNumber: ex.sets.length + 1,
              setType: 'EFECTIVA' as SetType,
              weightKg: prev ? prev.weightKg : 0,
              reps: prev ? prev.reps : 10,
              completed: false,
              completedAt: null,
            },
          ],
        };
      });

      commitSession({ ...session, exercises });
    },
    [session, commitSession],
  );

  const removeSetFromExercise = useCallback(
    (exerciseIdx: number, setIdx: number) => {
      if (!session) {
        return;
      }
      const exercises = session.exercises.map((ex, eIdx) => {
        if (eIdx !== exerciseIdx || ex.sets.length <= 1) {
          return ex;
        }
        const remaining = ex.sets
          .filter((_, idx) => idx !== setIdx)
          .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
        return { ...ex, sets: remaining };
      });
      commitSession({ ...session, exercises });
    },
    [session, commitSession],
  );

  const handleSelectExerciseFromPicker = useCallback(
    async (exerciseId: string) => {
      if (!session || pickerMode === null) {
        return;
      }
      const perf = await getLastPerformanceMapLocal(userId, [exerciseId]);
      const last = perf.get(exerciseId);
      if (last) {
        setLastPerfMap((prev) => {
          const next = new Map(prev);
          next.set(exerciseId, last);
          return next;
        });
      }

      if (pickerMode === 'add') {
        const refSet = last?.sets[0];
        const newExercise = {
          id: generateUuidV7(),
          exerciseId,
          orderIndex: session.exercises.length,
          restSeconds: 90,
          notes: null,
          sets: Array.from({ length: 3 }).map((_, idx) => ({
            id: generateUuidV7(),
            setNumber: idx + 1,
            setType: 'EFECTIVA' as SetType,
            weightKg: refSet ? refSet.weightKg : 0,
            reps: refSet ? refSet.reps : 10,
            completed: false,
            completedAt: null,
          })),
        };
        commitSession({ ...session, exercises: [...session.exercises, newExercise] });
      } else {
        const targetIndex = pickerMode;
        const refSet = last?.sets[0];
        const exercises = session.exercises.map((ex, idx) => {
          if (idx !== targetIndex) {
            return ex;
          }
          return {
            ...ex,
            exerciseId,
            sets: ex.sets.map((s) => ({
              ...s,
              weightKg: refSet ? refSet.weightKg : 0,
              reps: refSet ? refSet.reps : s.reps,
              completed: false,
              completedAt: null,
            })),
          };
        });
        commitSession({ ...session, exercises });
      }

      setPickerMode(null);
      setPickerSearch('');
    },
    [session, pickerMode, userId, commitSession],
  );

  const removeExercise = useCallback(
    (exerciseIdx: number) => {
      if (!session) {
        return;
      }
      const remaining = session.exercises
        .filter((_, idx) => idx !== exerciseIdx)
        .map((ex, idx) => ({ ...ex, orderIndex: idx }));
      commitSession({ ...session, exercises: remaining });
    },
    [session, commitSession],
  );

  const confirmFinish = useCallback(async () => {
    if (!session) {
      return;
    }
    if (session.exercises.length === 0) {
      Alert.alert('Sin ejercicios', 'Agregá al menos un ejercicio antes de finalizar.');
      return;
    }

    setFinishing(true);
    try {
      const result = await completeWorkoutSessionOffline({
        session,
        rpe,
        notes: notes.trim() ? notes.trim() : null,
        bodyWeightKgSnapshot: currentBodyWeightKg ?? session.bodyWeightKgSnapshot,
      });

      setFinishSheetOpen(false);
      void syncPendingWorkouts().catch(() => undefined);

      router.replace({
        pathname: '/workout/[id]',
        params: {
          id: result.session.id,
          newPrs: String(result.newPersonalRecords.length),
        },
      });
    } finally {
      setFinishing(false);
    }
  }, [session, rpe, notes, currentBodyWeightKg, router]);

  const confirmDiscard = useCallback(() => {
    if (!session) {
      return;
    }
    Alert.alert(
      'Descartar entrenamiento',
      'Se perderán las series cargadas en esta sesión en curso.',
      [
        { text: 'Seguir entrenando', style: 'cancel' },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: () => {
            void discardActiveWorkoutLocal(session.id).then(() => {
              router.back();
            });
          },
        },
      ],
    );
  }, [session, router]);

  const displayWeightValue = useCallback(
    (weightKg: number): string => {
      if (weightKg <= 0) {
        return '';
      }
      const val = weightUnit === 'lb' ? kgToLb(weightKg) : weightKg;
      return String(Math.round(val * 100) / 100);
    },
    [weightUnit],
  );

  return {
    loading,
    session,
    weightUnit,
    exerciseById,
    lastPerfMap,
    elapsedDisplay: formatClock(elapsedSeconds),
    durationMinutesDisplay: Math.max(1, Math.round(elapsedSeconds / 60)),
    restSecondsRemaining,
    restDisplay: formatClock(restSecondsRemaining),
    liveStats,
    pickerMode,
    pickerSearch,
    filteredPickerExercises,
    finishSheetOpen,
    rpe,
    notes,
    finishing,
    goBack: () => router.back(),
    setPickerMode,
    setPickerSearch,
    setFinishSheetOpen,
    setRpe,
    setNotes,
    displayWeightValue,
    startRestTimer,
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
  };
}
