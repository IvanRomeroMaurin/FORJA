import type { RoutineDayInput, RoutineDto } from '@forja/domain';
import { generateUuidV7 } from '@forja/domain';
import type { Routine } from '../../domain/entities/routine.entity';
import type { PersistRoutineDayInput } from '../../domain/entities/routine.types';

export function toRoutineDto(routine: Routine): RoutineDto {
  return {
    id: routine.id,
    userId: routine.userId,
    slug: routine.slug,
    name: routine.name,
    description: routine.description,
    isTemplate: routine.isTemplate,
    isActive: routine.isActive,
    archivedAt: routine.archivedAt ? routine.archivedAt.toISOString() : null,
    createdAt: routine.createdAt.toISOString(),
    updatedAt: routine.updatedAt.toISOString(),
    days: routine.days.map((day) => ({
      id: day.id,
      routineId: day.routineId,
      name: day.name,
      orderIndex: day.orderIndex,
      scheduledWeekday: day.scheduledWeekday,
      exercises: day.exercises.map((exercise) => ({
        id: exercise.id,
        routineDayId: exercise.routineDayId,
        exerciseId: exercise.exerciseId,
        orderIndex: exercise.orderIndex,
        targetSets: exercise.targetSets,
        targetRepsMin: exercise.targetRepsMin,
        targetRepsMax: exercise.targetRepsMax,
        restSeconds: exercise.restSeconds,
        notes: exercise.notes,
      })),
    })),
  };
}

export function mapRoutineDaysInput(days: readonly RoutineDayInput[]): PersistRoutineDayInput[] {
  return days.map((day) => ({
    id: day.id ?? generateUuidV7(),
    name: day.name,
    orderIndex: day.orderIndex,
    scheduledWeekday: day.scheduledWeekday ?? null,
    exercises: day.exercises.map((exercise) => ({
      id: exercise.id ?? generateUuidV7(),
      exerciseId: exercise.exerciseId,
      orderIndex: exercise.orderIndex,
      targetSets: exercise.targetSets,
      targetRepsMin: exercise.targetRepsMin,
      targetRepsMax: exercise.targetRepsMax,
      restSeconds: exercise.restSeconds,
      notes: exercise.notes ?? null,
    })),
  }));
}

export function collectExerciseIds(days: readonly RoutineDayInput[]): string[] {
  const ids = new Set<string>();
  for (const day of days) {
    for (const exercise of day.exercises) {
      ids.add(exercise.exerciseId);
    }
  }
  return [...ids];
}
