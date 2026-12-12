import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { type SetType, calculateStrengthCaloriesKcal, kgToLb, lbToKg } from '@forja/domain';
import { useAuthStore } from '@/features/auth';
import {
  type LocalExerciseRecord,
  listExercisesLocal,
  seedDefaultExercisesOffline,
} from '@/features/exercises';
import { profileRemote } from '@/features/profile';
import { toLocalDateKey } from '@/shared/lib/format';
import {
  type LocalPersonalRecord,
  type LocalWorkoutSessionRecord,
  deleteCompletedWorkoutOffline,
  getWorkoutSessionByIdLocal,
  listLocalPersonalRecords,
  updateCompletedWorkoutOffline,
} from '../data/workouts.local';
import { syncPendingWorkouts } from '../data/workouts.remote';
import { resolveWorkoutTiming } from './workout-timing';

const SET_TYPE_CYCLE: readonly SetType[] = ['EFECTIVA', 'CALENTAMIENTO', 'FALLO', 'DROPSET'];

export function useWorkoutDetailController(sessionId: string) {
  const router = useRouter();
  const userId = useAuthStore((state) => state.user?.id ?? '');

  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<LocalWorkoutSessionRecord | null>(null);
  const [draft, setDraft] = useState<LocalWorkoutSessionRecord | null>(null);
  const [draftDateKey, setDraftDateKey] = useState('');
  const [draftDurationText, setDraftDurationText] = useState('');
  const [timingError, setTimingError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [catalog, setCatalog] = useState<LocalExerciseRecord[]>([]);
  const [sessionPrs, setSessionPrs] = useState<LocalPersonalRecord[]>([]);

  const overviewQuery = useQuery({
    queryKey: ['profile', 'overview'],
    queryFn: () => profileRemote.getOverview(),
    enabled: userId.length > 0,
  });

  const weightUnit = overviewQuery.data?.preferences.weightUnit ?? 'kg';

  const exerciseById = useMemo(() => {
    const map = new Map<string, LocalExerciseRecord>();
    for (const ex of catalog) {
      map.set(ex.id, ex);
    }
    return map;
  }, [catalog]);

  const loadData = useCallback(async () => {
    if (!userId || !sessionId) {
      return;
    }
    setLoading(true);
    await seedDefaultExercisesOffline();
    const [found, exercises, allPrs] = await Promise.all([
      getWorkoutSessionByIdLocal(sessionId),
      listExercisesLocal(userId),
      listLocalPersonalRecords(userId),
    ]);
    setSession(found);
    setCatalog(exercises);
    setSessionPrs(allPrs.filter((pr) => pr.workoutSessionId === sessionId));
    setLoading(false);
  }, [userId, sessionId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const startEditing = useCallback(() => {
    if (!session) {
      return;
    }
    setDraft(JSON.parse(JSON.stringify(session)) as LocalWorkoutSessionRecord);
    setDraftDateKey(toLocalDateKey(new Date(session.finishedAt ?? session.startedAt)));
    setDraftDurationText(String(Math.max(1, session.durationMinutes)));
    setTimingError(null);
    setEditing(true);
  }, [session]);

  const cancelEditing = useCallback(() => {
    setDraft(null);
    setTimingError(null);
    setEditing(false);
  }, []);

  const updateDraftDate = useCallback((nextDate: string) => {
    setDraftDateKey(nextDate);
    setTimingError(null);
  }, []);

  const updateDraftDuration = useCallback((nextDuration: string) => {
    setDraftDurationText(nextDuration);
    setTimingError(null);
  }, []);

  const previewCaloriesKcal = useMemo(() => {
    if (!draft) {
      return null;
    }
    const weight =
      draft.bodyWeightKgSnapshot ?? overviewQuery.data?.profile?.currentWeightKg ?? null;
    const durationMinutes = Number(draftDurationText.trim());
    if (!weight || weight <= 0 || !Number.isInteger(durationMinutes) || durationMinutes < 1) {
      return draft.estimatedCaloriesKcal;
    }
    return calculateStrengthCaloriesKcal({
      weightKg: weight,
      durationMinutes,
      rpe: draft.rpe,
    });
  }, [draft, draftDurationText, overviewQuery.data?.profile?.currentWeightKg]);

  const updateDraftTitle = useCallback((title: string) => {
    setDraft((prev) => (prev ? { ...prev, title } : prev));
  }, []);

  const updateDraftNotes = useCallback((notes: string) => {
    setDraft((prev) => (prev ? { ...prev, notes } : prev));
  }, []);

  const updateDraftRpe = useCallback((rpe: number | null) => {
    setDraft((prev) => (prev ? { ...prev, rpe } : prev));
  }, []);

  const updateDraftSetField = useCallback(
    (exIdx: number, setIdx: number, field: 'weight' | 'reps', raw: string) => {
      const normalized = raw.replace(',', '.');
      const parsed = Number(normalized);
      const safeNum = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;

      setDraft((prev) => {
        if (!prev) {
          return prev;
        }
        return {
          ...prev,
          exercises: prev.exercises.map((ex, i) => {
            if (i !== exIdx) {
              return ex;
            }
            return {
              ...ex,
              sets: ex.sets.map((s, j) => {
                if (j !== setIdx) {
                  return s;
                }
                if (field === 'weight') {
                  const weightKg = weightUnit === 'lb' ? lbToKg(safeNum) : safeNum;
                  return { ...s, weightKg: Math.min(1000, Math.round(weightKg * 100) / 100) };
                }
                return { ...s, reps: Math.min(200, Math.max(1, Math.round(safeNum || 1))) };
              }),
            };
          }),
        };
      });
    },
    [weightUnit],
  );

  const cycleDraftSetType = useCallback((exIdx: number, setIdx: number) => {
    setDraft((prev) => {
      if (!prev) {
        return prev;
      }
      return {
        ...prev,
        exercises: prev.exercises.map((ex, i) => {
          if (i !== exIdx) {
            return ex;
          }
          return {
            ...ex,
            sets: ex.sets.map((s, j) => {
              if (j !== setIdx) {
                return s;
              }
              const idx = SET_TYPE_CYCLE.indexOf(s.setType);
              return {
                ...s,
                setType: SET_TYPE_CYCLE[(idx + 1) % SET_TYPE_CYCLE.length] ?? 'EFECTIVA',
              };
            }),
          };
        }),
      };
    });
  }, []);

  const saveEdits = useCallback(async () => {
    if (!draft) {
      return;
    }
    if (!draft.title.trim()) {
      Alert.alert('Título requerido', 'Ingresá un nombre para la sesión.');
      return;
    }
    const resolvedTiming = resolveWorkoutTiming({
      dateKey: draftDateKey,
      durationMinutesText: draftDurationText,
      anchorFinishedAt: draft.finishedAt,
    });
    if ('error' in resolvedTiming) {
      setTimingError(resolvedTiming.error);
      return;
    }
    setSaving(true);
    try {
      await updateCompletedWorkoutOffline({
        ...draft,
        title: draft.title.trim(),
        startedAt: resolvedTiming.result.startedAt,
        finishedAt: resolvedTiming.result.finishedAt,
        bodyWeightKgSnapshot:
          draft.bodyWeightKgSnapshot ?? overviewQuery.data?.profile?.currentWeightKg ?? null,
        notes: draft.notes?.trim() ? draft.notes.trim() : null,
      });
      void syncPendingWorkouts().catch(() => undefined);
      setEditing(false);
      setDraft(null);
      setTimingError(null);
      await loadData();
    } finally {
      setSaving(false);
    }
  }, [
    draft,
    draftDateKey,
    draftDurationText,
    overviewQuery.data?.profile?.currentWeightKg,
    loadData,
  ]);

  const confirmDelete = useCallback(() => {
    if (!session) {
      return;
    }
    Alert.alert(
      'Eliminar sesión',
      'Se eliminará esta sesión y se recalcularán tus récords personales automáticamente.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            void deleteCompletedWorkoutOffline(userId, session.id).then(() => {
              void syncPendingWorkouts().catch(() => undefined);
              router.back();
            });
          },
        },
      ],
    );
  }, [session, userId, router]);

  const formatWeight = useCallback(
    (weightKg: number): string => {
      const val = weightUnit === 'lb' ? kgToLb(weightKg) : weightKg;
      return String(Math.round(val * 100) / 100);
    },
    [weightUnit],
  );

  return {
    loading,
    session,
    draft,
    draftDateKey,
    draftDurationText,
    timingError,
    previewCaloriesKcal,
    editing,
    saving,
    weightUnit,
    exerciseById,
    sessionPrs,
    goBack: () => router.back(),
    startEditing,
    cancelEditing,
    updateDraftTitle,
    updateDraftDate,
    updateDraftDuration,
    updateDraftNotes,
    updateDraftRpe,
    updateDraftSetField,
    cycleDraftSetType,
    saveEdits,
    confirmDelete,
    formatWeight,
  };
}
