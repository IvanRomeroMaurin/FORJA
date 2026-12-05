import { z } from 'zod';
import { CardioDisciplineSchema } from '../enums/training.enums';
import { CalendarDateSchema } from './profile.schema';

export const CARDIO_MODES = ['LIVE', 'MANUAL'] as const;
export const CardioModeSchema = z.enum(CARDIO_MODES);
export type CardioMode = z.infer<typeof CardioModeSchema>;

export const CARDIO_INTERVAL_KINDS = ['EFFORT', 'REST'] as const;
export const CardioIntervalKindSchema = z.enum(CARDIO_INTERVAL_KINDS);
export type CardioIntervalKind = z.infer<typeof CardioIntervalKindSchema>;

export const STEP_SOURCES = ['MANUAL', 'HEALTH_CONNECT', 'DEVICE_SENSOR'] as const;
export const StepSourceSchema = z.enum(STEP_SOURCES);
export type StepSource = z.infer<typeof StepSourceSchema>;

export const ACTIVITY_LIMITS = {
  minDurationSeconds: 1,
  maxDurationSeconds: 86_400,
  maxDistanceKm: 500,
  maxIntervals: 200,
  maxIntervalDistanceMeters: 100_000,
  maxRoutePoints: 2_000,
  maxDailySteps: 200_000,
  minRpe: 1,
  maxRpe: 10,
} as const;

export const CardioIntervalInputSchema = z.object({
  id: z.string().uuid(),
  orderIndex: z.number().int().min(0).max(ACTIVITY_LIMITS.maxIntervals),
  kind: CardioIntervalKindSchema,
  durationSeconds: z.number().int().min(1).max(ACTIVITY_LIMITS.maxDurationSeconds),
  distanceMeters: z
    .number()
    .int()
    .min(0)
    .max(ACTIVITY_LIMITS.maxIntervalDistanceMeters)
    .nullable()
    .optional(),
});

export const CardioRoutePointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  elapsedSeconds: z.number().min(0).max(ACTIVITY_LIMITS.maxDurationSeconds),
  distanceMeters: z
    .number()
    .min(0)
    .max(ACTIVITY_LIMITS.maxDistanceKm * 1000),
});

export type CardioRoutePoint = z.infer<typeof CardioRoutePointSchema>;

const CardioSessionBase = z.object({
  discipline: CardioDisciplineSchema,
  mode: CardioModeSchema,
  startedAt: z.string().datetime(),
  durationSeconds: z
    .number()
    .int()
    .min(ACTIVITY_LIMITS.minDurationSeconds)
    .max(ACTIVITY_LIMITS.maxDurationSeconds),
  distanceKm: z.number().min(0).max(ACTIVITY_LIMITS.maxDistanceKm).nullable().optional(),
  rpe: z
    .number()
    .int()
    .min(ACTIVITY_LIMITS.minRpe)
    .max(ACTIVITY_LIMITS.maxRpe)
    .nullable()
    .optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  intervals: z.array(CardioIntervalInputSchema).max(ACTIVITY_LIMITS.maxIntervals).default([]),
  routePoints: z.array(CardioRoutePointSchema).max(ACTIVITY_LIMITS.maxRoutePoints).optional(),
});

function validateUniqueIntervalOrder(
  data: { intervals: Array<{ orderIndex: number }> },
  ctx: z.RefinementCtx,
): void {
  const seen = new Set<number>();
  for (const interval of data.intervals) {
    if (seen.has(interval.orderIndex)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['intervals'],
        message: 'Los intervalos no pueden repetir orderIndex.',
      });
      return;
    }
    seen.add(interval.orderIndex);
  }
}

export const CreateCardioSessionSchema = CardioSessionBase.extend({
  id: z.string().uuid(),
}).superRefine(validateUniqueIntervalOrder);

export const UpdateCardioSessionSchema = CardioSessionBase.superRefine(validateUniqueIntervalOrder);

export const ListCardioQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  offset: z.coerce.number().int().min(0).default(0),
});

export const UpsertDailyStepsSchema = z.object({
  steps: z.number().int().min(0).max(ACTIVITY_LIMITS.maxDailySteps),
  source: StepSourceSchema,
});

export const ListStepsQuerySchema = z
  .object({
    from: CalendarDateSchema,
    to: CalendarDateSchema,
  })
  .refine((q) => q.from <= q.to, { message: 'from no puede ser posterior a to.', path: ['from'] })
  .refine(
    (q) =>
      (new Date(`${q.to}T00:00:00.000Z`).getTime() -
        new Date(`${q.from}T00:00:00.000Z`).getTime()) /
        86_400_000 <=
      366,
    { message: 'El rango máximo es de 366 días.', path: ['to'] },
  );

export const CardioIntervalDtoSchema = z.object({
  id: z.string().uuid(),
  orderIndex: z.number().int().min(0),
  kind: CardioIntervalKindSchema,
  durationSeconds: z.number().int().min(1),
  distanceMeters: z.number().int().min(0).nullable(),
});

export const CardioSessionDtoSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  discipline: CardioDisciplineSchema,
  mode: CardioModeSchema,
  startedAt: z.string().datetime(),
  durationSeconds: z.number().int().min(1),
  distanceKm: z.number().min(0).nullable(),
  paceMinPerKm: z.number().positive().nullable(),
  speedKmh: z.number().min(0).nullable(),
  rpe: z.number().int().min(1).max(10).nullable(),
  bodyWeightKgSnapshot: z.number().positive().nullable(),
  estimatedCaloriesKcal: z.number().int().min(0),
  notes: z.string().nullable(),
  intervals: z.array(CardioIntervalDtoSchema),
  routePoints: z.array(CardioRoutePointSchema).default([]),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const DailyStepLogDtoSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  date: CalendarDateSchema,
  steps: z.number().int().min(0),
  source: StepSourceSchema,
  distanceKm: z.number().min(0),
  estimatedCaloriesKcal: z.number().int().min(0),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const CardioSessionsListSchema = z.array(CardioSessionDtoSchema);
export const DailyStepLogsListSchema = z.array(DailyStepLogDtoSchema);

export type CreateCardioSessionInput = z.infer<typeof CreateCardioSessionSchema>;
export type UpdateCardioSessionInput = z.infer<typeof UpdateCardioSessionSchema>;
export type CardioIntervalInput = z.infer<typeof CardioIntervalInputSchema>;
export type ListCardioQuery = z.infer<typeof ListCardioQuerySchema>;
export type UpsertDailyStepsInput = z.infer<typeof UpsertDailyStepsSchema>;
export type ListStepsQuery = z.infer<typeof ListStepsQuerySchema>;
export type CardioIntervalDto = z.infer<typeof CardioIntervalDtoSchema>;
export type CardioSessionDto = z.infer<typeof CardioSessionDtoSchema>;
export type DailyStepLogDto = z.infer<typeof DailyStepLogDtoSchema>;
