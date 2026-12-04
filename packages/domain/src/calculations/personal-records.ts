import { z } from 'zod';
import type { SetType } from '../enums/training.enums';
import { estimateOneRepMax } from './strength';

export const PERSONAL_RECORD_TYPES = ['MAX_WEIGHT', 'MAX_ESTIMATED_1RM'] as const;
export const PersonalRecordTypeSchema = z.enum(PERSONAL_RECORD_TYPES);
export type PersonalRecordType = z.infer<typeof PersonalRecordTypeSchema>;

export interface PrCandidateSet {
  id: string;
  weightKg: number;
  reps: number;
  setType: SetType;
  completed: boolean;
}

export interface PersonalRecordEntry {
  value: number;
  setId: string;
}

export interface ExercisePersonalRecords {
  maxWeight: PersonalRecordEntry | null;
  maxEstimated1Rm: PersonalRecordEntry | null;
}

export interface DetectedPersonalRecord {
  type: PersonalRecordType;
  value: number;
  previousValue: number | null;
  setId: string;
}

/**
 * Regla de negocio: una serie solo compite por PR si está completada,
 * no es de CALENTAMIENTO, tiene peso > 0 kg y al menos 1 repetición entera.
 */
export function isEligibleForPersonalRecord(set: PrCandidateSet): boolean {
  return (
    set.completed &&
    set.setType !== 'CALENTAMIENTO' &&
    Number.isFinite(set.weightKg) &&
    set.weightKg > 0 &&
    Number.isInteger(set.reps) &&
    set.reps >= 1
  );
}

/**
 * Calcula (o recalcula desde cero tras editar/borrar una sesión) los PRs vigentes
 * de un ejercicio: mayor peso máximo absoluto y mayor 1RM estimado por Epley.
 */
export function computeExercisePersonalRecords(
  sets: readonly PrCandidateSet[],
): ExercisePersonalRecords {
  let maxWeight: PersonalRecordEntry | null = null;
  let maxEstimated1Rm: PersonalRecordEntry | null = null;

  for (const set of sets) {
    if (!isEligibleForPersonalRecord(set)) {
      continue;
    }

    const roundedWeight = Math.round(set.weightKg * 100) / 100;
    const estimated1Rm = estimateOneRepMax(set.weightKg, set.reps);

    if (!maxWeight || roundedWeight > maxWeight.value) {
      maxWeight = { value: roundedWeight, setId: set.id };
    }

    if (!maxEstimated1Rm || estimated1Rm > maxEstimated1Rm.value) {
      maxEstimated1Rm = { value: estimated1Rm, setId: set.id };
    }
  }

  return { maxWeight, maxEstimated1Rm };
}

/**
 * Detecta nuevos récords personales conseguidos en una sesión comparando contra
 * los récords históricos previos del mismo ejercicio.
 */
export function detectNewPersonalRecords(
  previousRecords: ExercisePersonalRecords,
  sessionSets: readonly PrCandidateSet[],
): DetectedPersonalRecord[] {
  const sessionBest = computeExercisePersonalRecords(sessionSets);
  const detected: DetectedPersonalRecord[] = [];

  if (
    sessionBest.maxWeight &&
    (!previousRecords.maxWeight || sessionBest.maxWeight.value > previousRecords.maxWeight.value)
  ) {
    detected.push({
      type: 'MAX_WEIGHT',
      value: sessionBest.maxWeight.value,
      previousValue: previousRecords.maxWeight?.value ?? null,
      setId: sessionBest.maxWeight.setId,
    });
  }

  if (
    sessionBest.maxEstimated1Rm &&
    (!previousRecords.maxEstimated1Rm ||
      sessionBest.maxEstimated1Rm.value > previousRecords.maxEstimated1Rm.value)
  ) {
    detected.push({
      type: 'MAX_ESTIMATED_1RM',
      value: sessionBest.maxEstimated1Rm.value,
      previousValue: previousRecords.maxEstimated1Rm?.value ?? null,
      setId: sessionBest.maxEstimated1Rm.setId,
    });
  }

  return detected;
}
