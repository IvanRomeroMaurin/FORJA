import { z } from 'zod';
import {
  ActivityLevelSchema,
  BiologicalSexSchema,
  DistanceUnitSchema,
  WeightUnitSchema,
} from '../enums/training.enums';
import {
  BODY_WEIGHT_KG_MAX,
  BODY_WEIGHT_KG_MIN,
  DAILY_STEP_GOAL_MAX,
  DAILY_STEP_GOAL_MIN,
  HEIGHT_CM_MAX,
  HEIGHT_CM_MIN,
  WEEKLY_WORKOUT_DAYS_GOAL_MAX,
  WEEKLY_WORKOUT_DAYS_GOAL_MIN,
  isValidCalendarDate,
} from '../utils/biometrics';

export const CalendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'La fecha debe tener formato YYYY-MM-DD.')
  .refine(isValidCalendarDate, 'La fecha ingresada no es válida.');

export const HeightCmSchema = z
  .number()
  .int('La altura debe ser un número entero en centímetros.')
  .min(HEIGHT_CM_MIN, `La altura mínima permitida es ${HEIGHT_CM_MIN} cm.`)
  .max(HEIGHT_CM_MAX, `La altura máxima permitida es ${HEIGHT_CM_MAX} cm.`);

export const BodyWeightKgSchema = z
  .number()
  .min(BODY_WEIGHT_KG_MIN, `El peso mínimo permitido es ${BODY_WEIGHT_KG_MIN} kg.`)
  .max(BODY_WEIGHT_KG_MAX, `El peso máximo permitido es ${BODY_WEIGHT_KG_MAX} kg.`);

export const CompleteOnboardingRequestSchema = z.object({
  birthDate: CalendarDateSchema,
  biologicalSex: BiologicalSexSchema,
  heightCm: HeightCmSchema,
  weightKg: BodyWeightKgSchema,
  activityLevel: ActivityLevelSchema,
  weightLogId: z.string().uuid().optional(),
  recordedAt: z.string().datetime().optional(),
});
export type CompleteOnboardingRequest = z.infer<typeof CompleteOnboardingRequestSchema>;

export const UpdateProfileRequestSchema = z
  .object({
    birthDate: CalendarDateSchema.optional(),
    biologicalSex: BiologicalSexSchema.optional(),
    heightCm: HeightCmSchema.optional(),
    activityLevel: ActivityLevelSchema.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debés enviar al menos un campo para actualizar el perfil.',
  });
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export const CreateBodyWeightLogRequestSchema = z.object({
  id: z.string().uuid().optional(),
  weightKg: BodyWeightKgSchema,
  recordedAt: z.string().datetime().optional(),
});
export type CreateBodyWeightLogRequest = z.infer<typeof CreateBodyWeightLogRequestSchema>;

export const UpdatePreferencesRequestSchema = z
  .object({
    weightUnit: WeightUnitSchema.optional(),
    distanceUnit: DistanceUnitSchema.optional(),
    dailyStepGoal: z
      .number()
      .int('La meta diaria de pasos debe ser un número entero.')
      .min(DAILY_STEP_GOAL_MIN, `La meta mínima es ${DAILY_STEP_GOAL_MIN} pasos.`)
      .max(DAILY_STEP_GOAL_MAX, `La meta máxima es ${DAILY_STEP_GOAL_MAX} pasos.`)
      .optional(),
    weeklyWorkoutDaysGoal: z
      .number()
      .int('Los días objetivo deben ser un número entero.')
      .min(WEEKLY_WORKOUT_DAYS_GOAL_MIN, `El mínimo es ${WEEKLY_WORKOUT_DAYS_GOAL_MIN} día.`)
      .max(WEEKLY_WORKOUT_DAYS_GOAL_MAX, `El máximo es ${WEEKLY_WORKOUT_DAYS_GOAL_MAX} días.`)
      .optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debés enviar al menos una preferencia para actualizar.',
  });
export type UpdatePreferencesRequest = z.infer<typeof UpdatePreferencesRequestSchema>;

export const UserProfileResponseSchema = z.object({
  userId: z.string().uuid(),
  birthDate: CalendarDateSchema,
  biologicalSex: BiologicalSexSchema,
  heightCm: HeightCmSchema,
  activityLevel: ActivityLevelSchema,
  currentWeightKg: BodyWeightKgSchema.nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type UserProfileResponse = z.infer<typeof UserProfileResponseSchema>;

export const BodyWeightLogResponseSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  weightKg: BodyWeightKgSchema,
  recordedAt: z.string().datetime(),
  createdAt: z.string().datetime(),
});
export type BodyWeightLogResponse = z.infer<typeof BodyWeightLogResponseSchema>;

export const BodyWeightLogsListResponseSchema = z.object({
  items: z.array(BodyWeightLogResponseSchema),
});
export type BodyWeightLogsListResponse = z.infer<typeof BodyWeightLogsListResponseSchema>;

export const UserPreferencesResponseSchema = z.object({
  userId: z.string().uuid(),
  weightUnit: WeightUnitSchema,
  distanceUnit: DistanceUnitSchema,
  dailyStepGoal: z.number().int(),
  weeklyWorkoutDaysGoal: z.number().int(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type UserPreferencesResponse = z.infer<typeof UserPreferencesResponseSchema>;

export const ProfileOverviewResponseSchema = z.object({
  profile: UserProfileResponseSchema.nullable(),
  preferences: UserPreferencesResponseSchema,
  onboardingCompleted: z.boolean(),
});
export type ProfileOverviewResponse = z.infer<typeof ProfileOverviewResponseSchema>;
