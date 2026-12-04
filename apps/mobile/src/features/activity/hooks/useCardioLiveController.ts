import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { type CardioDiscipline, computeCardioMetrics } from '@forja/domain';
import { parseDecimalInput } from '@/shared/lib/format';
import {
  type CompleteLiveCardioInput,
  completeLiveCardioOffline,
  discardActiveCardioLocal,
  elapsedSecondsOf,
  getActiveCardioSessionLocal,
  persistCardioSessionLocal,
  setCardioClockPaused,
  startLiveCardioOffline,
  toggleCardioInterval,
} from '../data/activity.local';
import type { LocalCardioSessionRecord } from '../data/activity.types';
import { syncPendingActivity } from '../data/activity.remote';
import { distanceFromDisplay, paceForUnit, speedForUnit } from './activity-format';
import { useActivityProfile } from './useActivityProfile';

export function useCardioLiveController() {
  const router = useRouter();
  const { userId, bodyWeightKg, distanceUnit } = useActivityProfile();
  const [session, setSession] = useState<LocalCardioSessionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [discipline, setDiscipline] = useState<CardioDiscipline>('TROTE');
  const [effortMetersInput, setEffortMetersInput] = useState('');

  const [finishOpen, setFinishOpen] = useState(false);
  const [distanceInput, setDistanceInput] = useState('');
  const [rpe, setRpe] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [finishing, setFinishing] = useState(false);

  // Recuperación tras cierre de app: la sesión en curso vive en SQLite, no en memoria.
  useEffect(() => {
    if (!userId) {
      return;
    }
    let cancelled = false;
    void getActiveCardioSessionLocal(userId).then((active) => {
      if (cancelled) {
        return;
      }
      setSession(active);
      if (active) {
        setDiscipline(active.discipline);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const commit = useCallback((next: LocalCardioSessionRecord) => {
    setSession(next);
    void persistCardioSessionLocal(next);
  }, []);

  const start = useCallback(async () => {
    const meters = parseDecimalInput(effortMetersInput);
    const created = await startLiveCardioOffline({
      userId,
      discipline,
      bodyWeightKg,
      effortMeters: meters !== null && meters > 0 ? Math.round(meters) : null,
    });
    setNowMs(Date.now());
    setSession(created);
  }, [userId, discipline, bodyWeightKg, effortMetersInput]);

  const togglePause = useCallback(() => {
    if (!session) {
      return;
    }
    commit(setCardioClockPaused(session, session.clockResumedAt !== null, Date.now()));
  }, [session, commit]);

  const toggleInterval = useCallback(() => {
    if (session && session.clockResumedAt !== null) {
      commit(toggleCardioInterval(session, Date.now()));
    }
  }, [session, commit]);

  const elapsedSeconds = session ? elapsedSecondsOf(session, nowMs) : 0;
  const running = session?.clockResumedAt != null;
  const blockSeconds =
    session && session.openIntervalKind !== null && session.openIntervalStartSeconds !== null
      ? Math.max(0, elapsedSeconds - session.openIntervalStartSeconds)
      : 0;

  const distanceKm = useMemo(() => {
    const value = parseDecimalInput(distanceInput);
    return value !== null && value >= 0 ? distanceFromDisplay(value, distanceUnit) : null;
  }, [distanceInput, distanceUnit]);

  const liveMetrics = useMemo(() => {
    if (!session || elapsedSeconds < 1) {
      return { paceMinPerKm: null, speedKmh: null, estimatedCaloriesKcal: 0 };
    }
    return computeCardioMetrics({
      discipline: session.discipline,
      durationSeconds: elapsedSeconds,
      distanceKm,
      rpe,
      weightKg: bodyWeightKg ?? session.bodyWeightKgSnapshot,
    });
  }, [session, elapsedSeconds, distanceKm, rpe, bodyWeightKg]);

  const confirmFinish = useCallback(async () => {
    if (!session) {
      return;
    }
    const trimmed = notes.trim();
    const input: CompleteLiveCardioInput = {
      session,
      distanceKm,
      rpe,
      notes: trimmed === '' ? null : trimmed,
      bodyWeightKg,
    };
    setFinishing(true);
    try {
      const completed = await completeLiveCardioOffline(input);
      void syncPendingActivity().catch(() => undefined);
      router.replace({ pathname: '/cardio/[id]', params: { id: completed.id } });
    } finally {
      setFinishing(false);
    }
  }, [session, notes, distanceKm, rpe, bodyWeightKg, router]);

  const confirmDiscard = useCallback(() => {
    if (!session) {
      router.back();
      return;
    }
    Alert.alert('Descartar sesión', 'Se pierde lo registrado hasta ahora.', [
      { text: 'Seguir', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          void discardActiveCardioLocal(session.id).then(() => router.back());
        },
      },
    ]);
  }, [session, router]);

  return {
    session,
    loading,
    discipline,
    effortMetersInput,
    distanceUnit,
    running,
    elapsedSeconds,
    blockSeconds,
    paceDisplayValue: paceForUnit(liveMetrics.paceMinPerKm, distanceUnit),
    speedDisplayValue: speedForUnit(liveMetrics.speedKmh, distanceUnit),
    caloriesKcal: liveMetrics.estimatedCaloriesKcal,
    finishOpen,
    distanceInput,
    rpe,
    notes,
    finishing,
    setDiscipline,
    setEffortMetersInput,
    setFinishOpen,
    setDistanceInput,
    setRpe,
    setNotes,
    start,
    togglePause,
    toggleInterval,
    confirmFinish,
    confirmDiscard,
    goBack: () => router.back(),
  };
}
