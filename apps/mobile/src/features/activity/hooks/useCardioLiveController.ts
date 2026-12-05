import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { type CardioDiscipline, computeCardioMetrics } from '@forja/domain';
import { parseDecimalInput } from '@/shared/lib/format';
import { emitLocalEvent } from '@/shared/lib/local-events';
import {
  type CompleteLiveCardioInput,
  applyGpsFixesToActiveSession,
  completeLiveCardioOffline,
  discardActiveCardioLocal,
  elapsedSecondsOf,
  getActiveCardioSessionLocal,
  persistCardioSessionLocal,
  readCardioGpsProgress,
  resetCardioGpsAnchor,
  setCardioClockPaused,
  startLiveCardioOffline,
  toggleCardioInterval,
} from '../data/activity.local';
import type { LocalCardioSessionRecord } from '../data/activity.types';
import { syncPendingActivity } from '../data/activity.remote';
import {
  type GpsStartResult,
  getLastGpsSignalMs,
  isGpsTrackingActive,
  requestGpsPermission,
  resetGpsSignal,
  startGpsTracking,
  stopGpsTracking,
  watchForegroundGps,
} from '../data/gps-tracking';
import { getStepReader } from '../data/health-steps';
import { isGpsSignalFresh } from '../store/gps-track';
import {
  distanceFromDisplay,
  distanceToDisplay,
  paceForUnit,
  speedForUnit,
} from './activity-format';
import { useActivityProfile } from './useActivityProfile';

const STEP_DISCIPLINES = new Set<CardioDiscipline>(['CAMINATA', 'TROTE', 'SPRINT']);

function latestTimestamp(a: number | null, b: number | null): number | null {
  if (a === null) {
    return b;
  }
  if (b === null) {
    return a;
  }
  return Math.max(a, b);
}

export function useCardioLiveController() {
  const router = useRouter();
  const { userId, bodyWeightKg, distanceUnit } = useActivityProfile();
  const [session, setSession] = useState<LocalCardioSessionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [discipline, setDiscipline] = useState<CardioDiscipline>('TROTE');
  const [effortMetersInput, setEffortMetersInput] = useState('');

  const [useGps, setUseGps] = useState(true);
  const [gpsResult, setGpsResult] = useState<GpsStartResult | null>(null);
  const [gpsMeters, setGpsMeters] = useState(0);
  const [gpsLastTs, setGpsLastTs] = useState<number | null>(null);
  const [sessionStepsDelta, setSessionStepsDelta] = useState(0);
  const sessionStepsBaseRef = useRef(0);
  const sessionStepsDeltaRef = useRef(0);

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
        setGpsMeters(active.gpsDistanceMeters);
        setGpsLastTs(latestTimestamp(getLastGpsSignalMs(), active.gpsLastTimestampMs));
        // Si el sistema mató el servicio mientras la app estaba cerrada, lo reactivamos al volver.
        if (active.gpsEnabled) {
          void isGpsTrackingActive().then((running) => {
            if (!running) {
              void startGpsTracking().then(setGpsResult);
            }
          });
        }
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
    const permission = useGps ? await requestGpsPermission() : null;
    resetGpsSignal();

    // Persistimos la sesión antes de arrancar el GPS para no perder los primeros puntos recibidos.
    const created = await startLiveCardioOffline({
      userId,
      discipline,
      bodyWeightKg,
      effortMeters: meters !== null && meters > 0 ? Math.round(meters) : null,
      gpsEnabled: permission === 'STARTED',
    });

    if (permission === 'STARTED') {
      const started = await startGpsTracking();
      setGpsResult(started);
      if (started !== 'STARTED') {
        const withoutGps: LocalCardioSessionRecord = { ...created, gpsEnabled: false };
        await persistCardioSessionLocal(withoutGps);
        setGpsMeters(0);
        setGpsLastTs(null);
        setNowMs(Date.now());
        setSession(withoutGps);
        return;
      }
    } else {
      setGpsResult(permission);
    }

    setGpsMeters(0);
    setGpsLastTs(null);
    sessionStepsBaseRef.current = 0;
    sessionStepsDeltaRef.current = 0;
    setSessionStepsDelta(0);
    setNowMs(Date.now());
    setSession(created);
  }, [userId, discipline, bodyWeightKg, effortMetersInput, useGps]);

  const togglePause = useCallback(() => {
    if (!session) {
      return;
    }
    commit(setCardioClockPaused(session, session.clockResumedAt !== null, Date.now()));
    if (session.gpsEnabled) {
      void resetCardioGpsAnchor(session.id);
    }
  }, [session, commit]);

  const toggleInterval = useCallback(() => {
    if (session && session.clockResumedAt !== null) {
      commit(toggleCardioInterval(session, Date.now()));
    }
  }, [session, commit]);

  const elapsedSeconds = session ? elapsedSecondsOf(session, nowMs) : 0;
  const running = session?.clockResumedAt != null;
  const showSessionSteps = session !== null && STEP_DISCIPLINES.has(session.discipline);

  // Pasos en vivo de la sesión para caminata/trote/sprint usando el mismo sensor de hardware.
  useEffect(() => {
    if (!showSessionSteps || !running) {
      return;
    }
    const reader = getStepReader();
    if (!reader.subscribeLiveSteps) {
      return;
    }
    const unsubscribe = reader.subscribeLiveSteps((delta) => {
      if (delta > sessionStepsDeltaRef.current) {
        sessionStepsDeltaRef.current = delta;
        setSessionStepsDelta(delta);
      }
    });
    return () => {
      unsubscribe();
      sessionStepsBaseRef.current += sessionStepsDeltaRef.current;
      sessionStepsDeltaRef.current = 0;
      setSessionStepsDelta(0);
    };
  }, [showSessionSteps, running]);
  const blockSeconds =
    session && session.openIntervalKind !== null && session.openIntervalStartSeconds !== null
      ? Math.max(0, elapsedSeconds - session.openIntervalStartSeconds)
      : 0;

  // En primer plano escuchamos `watchPositionAsync` directo para enganche rápido en Android/Samsung,
  // mientras `startLocationUpdatesAsync` sostiene el recorrido cuando la pantalla se apaga.
  useEffect(() => {
    if (!session?.gpsEnabled || !running) {
      return;
    }
    const sessionId = session.id;
    let active = true;
    let stopWatch: (() => void) | null = null;

    void watchForegroundGps((fix) => {
      void applyGpsFixesToActiveSession([fix])
        .then(() => readCardioGpsProgress(sessionId))
        .then((progress) => {
          if (!active) {
            return;
          }
          if (progress) {
            setGpsMeters(progress.distanceMeters);
          }
          setGpsLastTs(latestTimestamp(getLastGpsSignalMs(), progress?.lastTimestampMs ?? null));
        });
    }).then((cleanup) => {
      if (!active) {
        cleanup();
      } else {
        stopWatch = cleanup;
      }
    });

    return () => {
      active = false;
      stopWatch?.();
    };
  }, [session?.id, session?.gpsEnabled, running]);

  // La tarea de ubicación escribe en SQLite aunque la UI no esté viva; acá reflejamos ese avance.
  const gpsPollTick = Math.floor(nowMs / 2000);
  useEffect(() => {
    if (!session?.gpsEnabled) {
      return;
    }
    void readCardioGpsProgress(session.id).then((progress) => {
      if (progress) {
        setGpsMeters(progress.distanceMeters);
        setGpsLastTs(latestTimestamp(getLastGpsSignalMs(), progress.lastTimestampMs));
      } else {
        const signalTs = getLastGpsSignalMs();
        if (signalTs !== null) {
          setGpsLastTs(signalTs);
        }
      }
    });
  }, [session?.id, session?.gpsEnabled, gpsPollTick]);

  const gpsDistanceKm = session?.gpsEnabled ? gpsMeters / 1000 : null;

  // Lo que el usuario escribe a mano gana sobre el GPS; sin nada escrito, vale el GPS.
  const distanceKm = useMemo(() => {
    const value = parseDecimalInput(distanceInput);
    if (value !== null && value >= 0) {
      return distanceFromDisplay(value, distanceUnit);
    }
    return gpsDistanceKm !== null && gpsDistanceKm > 0 ? gpsDistanceKm : null;
  }, [distanceInput, distanceUnit, gpsDistanceKm]);

  const openFinish = useCallback(() => {
    if (distanceInput.trim() === '' && gpsDistanceKm !== null && gpsDistanceKm > 0) {
      setDistanceInput(String(distanceToDisplay(gpsDistanceKm, distanceUnit)));
    }
    setFinishOpen(true);
  }, [distanceInput, gpsDistanceKm, distanceUnit]);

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
      await stopGpsTracking();
      const completed = await completeLiveCardioOffline(input);
      emitLocalEvent('activity-updated');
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
          void stopGpsTracking()
            .then(() => discardActiveCardioLocal(session.id))
            .then(() => router.back());
        },
      },
    ]);
  }, [session, router]);

  return {
    session,
    loading,
    discipline,
    useGps,
    gpsResult,
    gpsSignal: session?.gpsEnabled ? isGpsSignalFresh(gpsLastTs, nowMs) : null,
    liveDistanceKm: distanceKm,
    showSessionSteps,
    sessionSteps: sessionStepsBaseRef.current + sessionStepsDelta,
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
    openFinish,
    setFinishOpen,
    setDistanceInput,
    setUseGps,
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
