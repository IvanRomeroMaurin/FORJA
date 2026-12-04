import { Inject, Injectable } from '@nestjs/common';
import {
  type CreateWorkoutSessionInput,
  type CreateWorkoutSessionResponse,
  type NewPersonalRecordDto,
  calculateSessionEffectiveVolume,
  calculateStrengthCaloriesKcal,
  detectNewPersonalRecords,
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
} from '../../domain/exceptions/workout.errors';
import {
  WORKOUT_REPOSITORY,
  type IWorkoutRepository,
} from '../../domain/ports/workout-repository.port';
import { toWorkoutSessionDto } from '../dto/workout.presenter';
import {
  groupExistingPersonalRecords,
  recalculatePersonalRecordsForExercises,
} from '../helpers/recalculate-personal-records.helper';

@Injectable()
export class SaveWorkoutSessionUseCase {
  constructor(
    @Inject(WORKOUT_REPOSITORY) private readonly workoutRepo: IWorkoutRepository,
    @Inject(EXERCISE_LOOKUP_CONTRACT) private readonly exerciseLookup: IExerciseLookupContract,
    @Inject(USER_PROFILE_READER_CONTRACT)
    private readonly profileReader: IUserProfileReaderContract,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: IUnitOfWork,
  ) {}

  async execute(
    userId: string,
    input: CreateWorkoutSessionInput,
  ): Promise<CreateWorkoutSessionResponse> {
    // Sincronización idempotente offline-first: si el UUID ya existe para el usuario, devolvemos sin duplicar.
    const existing = await this.workoutRepo.findById(input.id);
    if (existing) {
      if (existing.userId !== userId) {
        throw new WorkoutSessionForbiddenError();
      }
      return {
        session: toWorkoutSessionDto(existing),
        newPersonalRecords: [],
      };
    }

    const exerciseIds = Array.from(new Set(input.exercises.map((item) => item.exerciseId)));
    const visibleExercises = await this.exerciseLookup.findVisibleByIds(userId, exerciseIds);
    const visibleIds = new Set(visibleExercises.map((item) => item.id));
    const missingIds = exerciseIds.filter((id) => !visibleIds.has(id));
    if (missingIds.length > 0) {
      throw new WorkoutExerciseNotFoundError(missingIds);
    }

    const startedAt = new Date(input.startedAt);
    const finishedAt = new Date(input.finishedAt);
    const durationMinutes = Math.max(
      0,
      Math.round((finishedAt.getTime() - startedAt.getTime()) / 60_000),
    );

    const allSets = input.exercises.flatMap((ex) => ex.sets);
    const totalEffectiveVolumeKg = calculateSessionEffectiveVolume(allSets);

    const biometrics = await this.profileReader.getBiometricSnapshot(userId);
    const bodyWeightKgSnapshot = biometrics?.currentWeightKg ?? null;
    const estimatedCaloriesKcal =
      bodyWeightKgSnapshot !== null && bodyWeightKgSnapshot > 0
        ? calculateStrengthCaloriesKcal({
            weightKg: bodyWeightKgSnapshot,
            durationMinutes,
            rpe: input.rpe ?? null,
          })
        : 0;

    return this.unitOfWork.execute(async () => {
      const previousPrEntities = await this.workoutRepo.listPersonalRecordsByUser(
        userId,
        exerciseIds,
      );
      const previousByExercise = groupExistingPersonalRecords(previousPrEntities);

      const newPersonalRecords: NewPersonalRecordDto[] = [];
      const setsGroupedByExercise = new Map<
        string,
        CreateWorkoutSessionInput['exercises'][number]['sets']
      >();
      for (const ex of input.exercises) {
        const current = setsGroupedByExercise.get(ex.exerciseId) ?? [];
        current.push(...ex.sets);
        setsGroupedByExercise.set(ex.exerciseId, current);
      }

      for (const [exerciseId, sets] of setsGroupedByExercise.entries()) {
        const previous = previousByExercise.get(exerciseId) ?? {
          maxWeight: null,
          maxEstimated1Rm: null,
        };
        const detected = detectNewPersonalRecords(previous, sets);
        for (const pr of detected) {
          newPersonalRecords.push({
            exerciseId,
            recordType: pr.type,
            value: pr.value,
            previousValue: pr.previousValue,
            workoutSetId: pr.setId,
          });
        }
      }

      const saved = await this.workoutRepo.create({
        id: input.id,
        userId,
        routineId: input.routineId ?? null,
        routineDayId: input.routineDayId ?? null,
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

      await recalculatePersonalRecordsForExercises(this.workoutRepo, userId, exerciseIds);

      return {
        session: toWorkoutSessionDto(saved),
        newPersonalRecords,
      };
    });
  }
}
