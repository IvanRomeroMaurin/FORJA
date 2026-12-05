import type { RoutineDayExerciseRow, RoutineDayRow, RoutineRow } from '../../../../database/schema';
import { Routine, RoutineDay, RoutineDayExercise } from '../../domain/entities/routine.entity';

export class RoutineMapper {
  static toDomain(
    rawRoutine: RoutineRow,
    rawDays: readonly RoutineDayRow[],
    rawExercisesByDayId: ReadonlyMap<string, readonly RoutineDayExerciseRow[]>,
  ): Routine {
    const days = [...rawDays]
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((dayRow) => {
        const exercises = [...(rawExercisesByDayId.get(dayRow.id) ?? [])]
          .sort((a, b) => a.orderIndex - b.orderIndex)
          .map(
            (exRow) =>
              new RoutineDayExercise(
                exRow.id,
                exRow.routineDayId,
                exRow.exerciseId,
                exRow.orderIndex,
                exRow.targetSets,
                exRow.targetRepsMin,
                exRow.targetRepsMax,
                exRow.restSeconds,
                exRow.notes,
              ),
          );

        return new RoutineDay(
          dayRow.id,
          dayRow.routineId,
          dayRow.name,
          dayRow.orderIndex,
          dayRow.scheduledWeekday,
          exercises,
        );
      });

    return new Routine(
      rawRoutine.id,
      rawRoutine.userId,
      rawRoutine.slug,
      rawRoutine.name,
      rawRoutine.description,
      rawRoutine.isTemplate,
      rawRoutine.isActive,
      rawRoutine.archivedAt,
      rawRoutine.createdAt,
      rawRoutine.updatedAt,
      days,
    );
  }
}
