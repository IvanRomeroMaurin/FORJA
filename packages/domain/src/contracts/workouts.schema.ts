import { z } from 'zod';
import { PersonalRecordTypeSchema } from '../calculations/personal-records';
import { SetTypeSchema } from '../enums/training.enums';

export const WORKOUT_SESSION_STATUSES = ['IN_PROGRESS', 'COMPLETED'] as const;
export const WorkoutSessionStatusSchema = z.enum(WORKOUT_SESSION_STATUSES);
export type WorkoutSessionStatus = z.infer<typeof WorkoutSessionStatusSchema>;

export const WORKOUT_LIMITS = {
  minWeightKg: 0,
  maxWeightKg: 1000,
  minReps: 1,
  maxReps: 200,
  minRestSeconds: 15,
  maxRestSeconds: 600,
  defaultRestSeconds: 90,
  minRpe: 1,
  maxRpe: 10,
} as const;

export const WorkoutSetInputSchema = z.object({
  id: z.string().uuid(),
  setNumber: z.number().int().min(1).max(100),
  setType: SetTypeSchema,
  weightKg: z.number().min(WORKOUT_LIMITS.minWeightKg).max(WORKOUT_LIMITS.maxWeightKg),
  reps: z.number().int().min(WORKOUT_LIMITS.minReps).max(WORKOUT_LIMITS.maxReps),
  completed: z.boolean(),
  completedAt: z.string().datetime().nullable().optional(),
});

export const WorkoutSessionExerciseInputSchema = z.object({
  id: z.string().uuid(),
  exerciseId: z.string().uuid(),
  orderIndex: z.number().int().min(0).max(100),
  restSeconds: z
    .number()
    .int()
    .min(WORKOUT_LIMITS.minRestSeconds)
    .max(WORKOUT_LIMITS.maxRestSeconds)
    .default(WORKOUT_LIMITS.defaultRestSeconds),
  notes: z.string().trim().max(500).nullable().optional(),
  sets: z.array(WorkoutSetInputSchema).max(50),
});

const WorkoutSessionTimeRangeBase = z.object({
  title: z.string().trim().min(1).max(120),
  startedAt: z.string().datetime(),
  finishedAt: z.string().datetime(),
  rpe: z.number().int().min(WORKOUT_LIMITS.minRpe).max(WORKOUT_LIMITS.maxRpe).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  exercises: z.array(WorkoutSessionExerciseInputSchema).min(1).max(40),
});

function validateFinishedNotBeforeStarted(
  data: { startedAt: string; finishedAt: string },
  ctx: z.RefinementCtx,
): void {
  if (new Date(data.finishedAt).getTime() < new Date(data.startedAt).getTime()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['finishedAt'],
      message: 'La fecha de finalización no puede ser anterior al inicio.',
    });
  }
}

export const CreateWorkoutSessionSchema = WorkoutSessionTimeRangeBase.extend({
  id: z.string().uuid(),
  routineId: z.string().uuid().nullable().optional(),
  routineDayId: z.string().uuid().nullable().optional(),
}).superRefine(validateFinishedNotBeforeStarted);

export const UpdateWorkoutSessionSchema = WorkoutSessionTimeRangeBase.superRefine(
  validateFinishedNotBeforeStarted,
);

export const ListWorkoutsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  offset: z.coerce.number().int().min(0).default(0),
});

export const WorkoutSetDtoSchema = z.object({
  id: z.string().uuid(),
  setNumber: z.number().int().min(1),
  setType: SetTypeSchema,
  weightKg: z.number().min(0),
  reps: z.number().int().min(1),
  completed: z.boolean(),
  completedAt: z.string().datetime().nullable(),
});

export const WorkoutSessionExerciseDtoSchema = z.object({
  id: z.string().uuid(),
  exerciseId: z.string().uuid(),
  orderIndex: z.number().int().min(0),
  restSeconds: z.number().int().min(15).max(600),
  notes: z.string().nullable(),
  sets: z.array(WorkoutSetDtoSchema),
});

export const PersonalRecordDtoSchema = z.object({
  id: z.string().uuid(),
  exerciseId: z.string().uuid(),
  recordType: PersonalRecordTypeSchema,
  value: z.number().positive(),
  workoutSetId: z.string().uuid(),
  workoutSessionId: z.string().uuid(),
  achievedAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const NewPersonalRecordDtoSchema = z.object({
  exerciseId: z.string().uuid(),
  recordType: PersonalRecordTypeSchema,
  value: z.number().positive(),
  previousValue: z.number().positive().nullable(),
  workoutSetId: z.string().uuid(),
});

export const WorkoutSessionDtoSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  routineId: z.string().uuid().nullable(),
  routineDayId: z.string().uuid().nullable(),
  title: z.string(),
  startedAt: z.string().datetime(),
  finishedAt: z.string().datetime(),
  durationMinutes: z.number().int().min(0),
  rpe: z.number().int().min(1).max(10).nullable(),
  bodyWeightKgSnapshot: z.number().positive().nullable(),
  totalEffectiveVolumeKg: z.number().min(0),
  estimatedCaloriesKcal: z.number().int().min(0),
  notes: z.string().nullable(),
  exercises: z.array(WorkoutSessionExerciseDtoSchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const CreateWorkoutSessionResponseSchema = z.object({
  session: WorkoutSessionDtoSchema,
  newPersonalRecords: z.array(NewPersonalRecordDtoSchema),
});

export const WorkoutSessionsListSchema = z.array(WorkoutSessionDtoSchema);
export const PersonalRecordsListSchema = z.array(PersonalRecordDtoSchema);

export const ExerciseLastPerformanceSetSchema = z.object({
  setNumber: z.number().int().min(1),
  setType: SetTypeSchema,
  weightKg: z.number().min(0),
  reps: z.number().int().min(1),
});

export const ExerciseLastPerformanceDtoSchema = z.object({
  exerciseId: z.string().uuid(),
  workoutSessionId: z.string().uuid(),
  finishedAt: z.string().datetime(),
  sets: z.array(ExerciseLastPerformanceSetSchema),
});

export type WorkoutSetInput = z.infer<typeof WorkoutSetInputSchema>;
export type WorkoutSessionExerciseInput = z.infer<typeof WorkoutSessionExerciseInputSchema>;
export type CreateWorkoutSessionInput = z.infer<typeof CreateWorkoutSessionSchema>;
export type UpdateWorkoutSessionInput = z.infer<typeof UpdateWorkoutSessionSchema>;
export type ListWorkoutsQuery = z.infer<typeof ListWorkoutsQuerySchema>;
export type WorkoutSetDto = z.infer<typeof WorkoutSetDtoSchema>;
export type WorkoutSessionExerciseDto = z.infer<typeof WorkoutSessionExerciseDtoSchema>;
export type PersonalRecordDto = z.infer<typeof PersonalRecordDtoSchema>;
export type NewPersonalRecordDto = z.infer<typeof NewPersonalRecordDtoSchema>;
export type WorkoutSessionDto = z.infer<typeof WorkoutSessionDtoSchema>;
export type CreateWorkoutSessionResponse = z.infer<typeof CreateWorkoutSessionResponseSchema>;
export type ExerciseLastPerformanceDto = z.infer<typeof ExerciseLastPerformanceDtoSchema>;
