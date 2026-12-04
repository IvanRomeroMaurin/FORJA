import { Inject, Injectable } from '@nestjs/common';
import {
  type UpdateWorkoutSessionInput,
  type WorkoutSessionDto,
  calculateSessionEffectiveVolume,
  calculateStrengthCaloriesKcal,
} from '@forja/domain';
import {
  EXERCISE_LOOKUP_CONTRACT,
  type IExerciseLookupContract,
} from '../../../../common/contracts/exercise-lookup.contract';
import { UNIT_OF_WORK, type IUnitOfWork } from '../../../../common/contracts/unit-of-work.contract';
import {
  USER_PROFILE_READER_CONTRACT,
  type IUserProfileReaderContract,
} from '../../../../common/contracts/user-profile-reader.contract';
import {
  WorkoutExerciseNotFoundError,
  WorkoutSessionForbiddenError,
  WorkoutSessionNotFoundError,
} from '../../domain/exceptions/workout.errors';
import {
  WORKOUT_REPOSITORY,
  type IWorkoutRepository,
} from '../../domain/ports/workout-repository.port';
import { toWorkoutSessionDto } from '../dto/workout.presenter';
import { recalculatePersonalRecordsForExercises } from '../helpers/recalculate-personal-records.helper';

@Injectable()
export class UpdateWorkoutSessionUseCase {
  constructor(
    @Inject(WORKOUT_REPOSITORY) private readonly workoutRepo: IWorkoutRepository,
    @Inject(EXERCISE_LOOKUP_CONTRACT) private readonly exerciseLookup: IExerciseLookupContract,
    @Inject(USER_PROFILE_READER_CONTRACT)
    private readonly profileReader: IUserProfileReaderContract,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(
    userId: string,
    sessionId: string,
    input: UpdateWorkoutSessionInput,
  ): Promise<WorkoutSessionDto> {
    const existing = await this.workoutRepo.findById(sessionId);
    if (!existing) {
      throw new WorkoutSessionNotFoundError(sessionId);
    }
    if (existing.userId !== userId) {
      throw new WorkoutSessionForbiddenError();
    }

    const newExerciseIds = Array.from(new Set(input.exercises.map((item) => item.exerciseId)));
    const visibleExercises = await this.exerciseLookup.findVisibleByIds(userId, newExerciseIds);
    const visibleIds = new Set(visibleExercises.map((item) => item.id));
    const missingIds = newExerciseIds.filter((id) => !visibleIds.has(id));
    if (missingIds.length > 0) {
      throw new WorkoutExerciseNotFoundError(missingIds);
    }

    const startedAt = new Date(input.startedAt);
    const finishedAt = new Date(input.finishedAt);
    const durationMinutes = Math.max(
      0,
      Math.round((finishedAt.getTime() - startedAt.getTime()) / 60_000),
    );
    const totalEffectiveVolumeKg = calculateSessionEffectiveVolume(
      input.exercises.flatMap((ex) => ex.sets),
    );

    // Conserva el peso corporal histórico de la sesión para no distorsionar calorías pasadas.
    let bodyWeightKgSnapshot = existing.bodyWeightKgSnapshot;
    if (bodyWeightKgSnapshot === null) {
      const biometrics = await this.profileReader.getBiometricSnapshot(userId);
      bodyWeightKgSnapshot = biometrics?.currentWeightKg ?? null;
    }

    const estimatedCaloriesKcal =
      bodyWeightKgSnapshot !== null && bodyWeightKgSnapshot > 0
        ? calculateStrengthCaloriesKcal({
            weightKg: bodyWeightKgSnapshot,
            durationMinutes,
            rpe: input.rpe ?? null,
          })
        : 0;

    const affectedExerciseIds = Array.from(
      new Set([...existing.exercises.map((ex) => ex.exerciseId), ...newExerciseIds]),
    );

    return this.unitOfWork.execute(async () => {
      const updated = await this.workoutRepo.update({
        id: existing.id,
        userId,
        routineId: existing.routineId,
        routineDayId: existing.routineDayId,
        title: input.title,
        startedAt,
        finishedAt,
        durationMinutes,
        rpe: input.rpe ?? null,
        bodyWeightKgSnapshot,
        totalEffectiveVolumeKg,
        estimatedCaloriesKcal,
        notes: input.notes ?? null,
        exercises: input.exercises.map((ex) => ({
          id: ex.id,
          exerciseId: ex.exerciseId,
          orderIndex: ex.orderIndex,
          restSeconds: ex.restSeconds,
          notes: ex.notes ?? null,
          sets: ex.sets.map((s) => ({
            id: s.id,
            setNumber: s.setNumber,
            setType: s.setType,
            weightKg: s.weightKg,
            reps: s.reps,
            completed: s.completed,
            completedAt: s.completedAt ? new Date(s.completedAt) : null,
          })),
        })),
      });

      await recalculatePersonalRecordsForExercises(this.workoutRepo, userId, affectedExerciseIds);

      return toWorkoutSessionDto(updated);
    });
  }
}
