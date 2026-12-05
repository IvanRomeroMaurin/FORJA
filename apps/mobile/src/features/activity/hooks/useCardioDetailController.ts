import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { computeCardioMetrics, computeCardioSplits } from '@forja/domain';
import {
  deleteCardioOffline,
  getCardioSessionByIdLocal,
  updateCardioOffline,
} from '../data/activity.local';
import type { LocalCardioSessionRecord } from '../data/activity.types';
import { syncPendingActivity } from '../data/activity.remote';
import { initialEditorValues, useCardioEditorState, validateEditorValues } from './useCardioEditor';
import { useActivityProfile } from './useActivityProfile';

export function useCardioDetailController(sessionId: string) {
  const router = useRouter();
  const { distanceUnit } = useActivityProfile();
  const [session, setSession] = useState<LocalCardioSessionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const editor = useCardioEditorState(initialEditorValues(null, distanceUnit));

  useEffect(() => {
    let cancelled = false;
    void getCardioSessionByIdLocal(sessionId).then((found) => {
      if (!cancelled) {
        setSession(found);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const startEditing = useCallback(() => {
    if (!session) {
      return;
    }
    editor.setValues(initialEditorValues(session, distanceUnit));
    editor.setError(null);
    setEditing(true);
  }, [session, distanceUnit, editor]);

  const saveEdit = useCallback(async () => {
    if (!session) {
      return;
    }
    const validation = validateEditorValues(editor.values, distanceUnit);
    if ('error' in validation) {
      editor.setError(validation.error);
      return;
    }
    setSaving(true);
    try {
      const { result } = validation;
      const updated = await updateCardioOffline({
        ...session,
        discipline: result.discipline,
        startedAt: result.startedAt,
        durationSeconds: result.durationSeconds,
        clockBaseSeconds: result.durationSeconds,
        distanceKm: result.distanceKm,
        rpe: result.rpe,
        notes: result.notes,
      });
      setSession(updated);
      setEditing(false);
      void syncPendingActivity().catch(() => undefined);
    } finally {
      setSaving(false);
    }
  }, [session, editor, distanceUnit]);

  const confirmDelete = useCallback(() => {
    Alert.alert('Eliminar sesión', 'Esta acción no se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            await deleteCardioOffline(sessionId);
            void syncPendingActivity().catch(() => undefined);
            router.back();
          })();
        },
      },
    ]);
  }, [sessionId, router]);

  const metrics = session
    ? computeCardioMetrics({
        discipline: session.discipline,
        durationSeconds: session.durationSeconds,
        distanceKm: session.distanceKm,
      })
    : null;

  const splitLengthMeters = distanceUnit === 'mi' ? 1609.344 : 1000;
  const routePoints = session?.routePoints ?? [];
  const splits = useMemo(
    () => computeCardioSplits(routePoints, splitLengthMeters),
    [routePoints, splitLengthMeters],
  );

  return {
    session,
    metrics,
    routePoints,
    splits,
    loading,
    editing,
    saving,
    distanceUnit,
    values: editor.values,
    error: editor.error,
    setField: editor.setField,
    startEditing,
    cancelEditing: () => setEditing(false),
    saveEdit,
    confirmDelete,
    goBack: () => router.back(),
  };
}
