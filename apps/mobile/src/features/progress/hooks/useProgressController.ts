import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  type ExerciseProgressPoint,
  buildWeeklyVolumeSeries,
  startOfWeekDateKey,
  totalCardioByDiscipline,
} from '@forja/domain';
import { getExerciseProgressLocal, listExercisesWithRecordsLocal } from '../data/progress.local';
import type { ExerciseWithRecords } from '../data/progress.types';
import { useActivitySnapshot } from './useActivitySnapshot';

export type ProgressTab = 'strength' | 'volume' | 'cardio';

export const VOLUME_WEEKS = 8;

export function useProgressController() {
  const router = useRouter();
  const activity = useActivitySnapshot();
  const [tab, setTab] = useState<ProgressTab>('strength');
  const [exercises, setExercises] = useState<ExerciseWithRecords[]>([]);
  const [openExercise, setOpenExercise] = useState<ExerciseWithRecords | null>(null);
  const [points, setPoints] = useState<ExerciseProgressPoint[]>([]);

  useEffect(() => {
    if (!activity.userId) {
      return;
    }
    void listExercisesWithRecordsLocal(activity.userId).then(setExercises);
  }, [activity.userId, activity.snapshot]);

  const selectExercise = useCallback(
    (exercise: ExerciseWithRecords | null) => {
      setOpenExercise(exercise);
      setPoints([]);
      if (exercise) {
        void getExerciseProgressLocal(activity.userId, exercise.exerciseId).then((result) =>
          setPoints(result.points),
        );
      }
    },
    [activity.userId],
  );

  const volumeSeries = useMemo(
    () =>
      buildWeeklyVolumeSeries(
        activity.snapshot.workouts.map((w) => ({
          dateKey: w.dateKey,
          durationMinutes: w.durationMinutes,
          volumeKg: w.volumeKg,
        })),
        startOfWeekDateKey(activity.todayKey),
        VOLUME_WEEKS,
      ),
    [activity.snapshot.workouts, activity.todayKey],
  );

  const cardioTotals = useMemo(
    () => totalCardioByDiscipline(activity.snapshot.cardio),
    [activity.snapshot.cardio],
  );

  return {
    tab,
    exercises,
    openExercise,
    points,
    volumeSeries,
    cardioTotals,
    weightUnit: activity.weightUnit,
    distanceUnit: activity.distanceUnit,
    setTab,
    selectExercise,
    goBack: () => router.back(),
  };
}
