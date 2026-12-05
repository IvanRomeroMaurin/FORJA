import { z } from 'zod';

export const ROUTINE_MIN_TARGET_SETS = 1;
export const ROUTINE_MAX_TARGET_SETS = 20;
export const ROUTINE_MIN_REPS = 1;
export const ROUTINE_MAX_REPS = 200;
export const ROUTINE_MIN_REST_SECONDS = 15;
export const ROUTINE_MAX_REST_SECONDS = 600;
export const ROUTINE_DEFAULT_REST_SECONDS = 90;
export const ROUTINE_MIN_DAYS = 1;
export const ROUTINE_MAX_DAYS = 7;

/** Día de la semana ISO-8601 opcional para planificar un día de rutina: 1 = Lunes … 7 = Domingo. */
export const ROUTINE_WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export type RoutineWeekday = (typeof ROUTINE_WEEKDAYS)[number];
export const RoutineWeekdaySchema = z
  .number()
  .int()
  .min(1, 'El día de la semana debe estar entre 1 (Lunes) y 7 (Domingo).')
  .max(7, 'El día de la semana debe estar entre 1 (Lunes) y 7 (Domingo).');

export const RoutineDayExerciseInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    exerciseId: z.string().uuid('El identificador del ejercicio debe ser un UUID válido.'),
    orderIndex: z.number().int().min(0),
    targetSets: z
      .number()
      .int()
      .min(ROUTINE_MIN_TARGET_SETS, `Mínimo ${ROUTINE_MIN_TARGET_SETS} serie objetivo.`)
      .max(ROUTINE_MAX_TARGET_SETS, `Máximo ${ROUTINE_MAX_TARGET_SETS} series objetivo.`),
    targetRepsMin: z
      .number()
      .int()
      .min(ROUTINE_MIN_REPS, `Mínimo ${ROUTINE_MIN_REPS} repetición.`)
      .max(ROUTINE_MAX_REPS, `Máximo ${ROUTINE_MAX_REPS} repeticiones.`),
    targetRepsMax: z
      .number()
      .int()
      .min(ROUTINE_MIN_REPS, `Mínimo ${ROUTINE_MIN_REPS} repetición.`)
      .max(ROUTINE_MAX_REPS, `Máximo ${ROUTINE_MAX_REPS} repeticiones.`),
    restSeconds: z
      .number()
      .int()
      .min(ROUTINE_MIN_REST_SECONDS, `El descanso mínimo es ${ROUTINE_MIN_REST_SECONDS} s.`)
      .max(ROUTINE_MAX_REST_SECONDS, `El descanso máximo es ${ROUTINE_MAX_REST_SECONDS} s.`)
      .default(ROUTINE_DEFAULT_REST_SECONDS),
    notes: z.string().trim().max(300).nullable().optional(),
  })
  .refine((data) => data.targetRepsMax >= data.targetRepsMin, {
    message: 'Las repeticiones máximas deben ser mayores o iguales a las mínimas.',
    path: ['targetRepsMax'],
  });
export type RoutineDayExerciseInput = z.infer<typeof RoutineDayExerciseInputSchema>;

export const RoutineDayInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z
      .string()
      .trim()
      .min(2, 'El nombre del día debe tener al menos 2 caracteres.')
      .max(100, 'El nombre del día no puede superar los 100 caracteres.'),
    orderIndex: z.number().int().min(0),
    scheduledWeekday: RoutineWeekdaySchema.nullable().optional(),
    exercises: z
      .array(RoutineDayExerciseInputSchema)
      .min(1, 'Cada día debe incluir al menos 1 ejercicio.')
      .max(25, 'Un día puede tener como máximo 25 ejercicios.'),
  })
  .refine(
    (day) => {
      const indices = day.exercises.map((item) => item.orderIndex);
      return new Set(indices).size === indices.length;
    },
    {
      message: 'Los índices de orden de los ejercicios dentro del día no pueden repetirse.',
      path: ['exercises'],
    },
  );
export type RoutineDayInput = z.infer<typeof RoutineDayInputSchema>;

export const CreateRoutineRequestSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z
      .string()
      .trim()
      .min(2, 'El nombre de la rutina debe tener al menos 2 caracteres.')
      .max(120, 'El nombre de la rutina no puede superar los 120 caracteres.'),
    description: z.string().trim().max(500).nullable().optional(),
    setActive: z.boolean().default(false),
    days: z
      .array(RoutineDayInputSchema)
      .min(ROUTINE_MIN_DAYS, 'La rutina debe tener al menos 1 día.')
      .max(ROUTINE_MAX_DAYS, `La rutina puede tener como máximo ${ROUTINE_MAX_DAYS} días.`),
  })
  .refine(
    (routine) => {
      const indices = routine.days.map((day) => day.orderIndex);
      return new Set(indices).size === indices.length;
    },
    {
      message: 'Los índices de orden de los días de la rutina no pueden repetirse.',
      path: ['days'],
    },
  );
export type CreateRoutineRequest = z.infer<typeof CreateRoutineRequestSchema>;

export const UpdateRoutineRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'El nombre de la rutina debe tener al menos 2 caracteres.')
      .max(120, 'El nombre de la rutina no puede superar los 120 caracteres.')
      .optional(),
    description: z.string().trim().max(500).nullable().optional(),
    days: z
      .array(RoutineDayInputSchema)
      .min(ROUTINE_MIN_DAYS, 'La rutina debe tener al menos 1 día.')
      .max(ROUTINE_MAX_DAYS, `La rutina puede tener como máximo ${ROUTINE_MAX_DAYS} días.`)
      .optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debés enviar al menos un campo para actualizar la rutina.',
  })
  .refine(
    (data) => {
      if (!data.days) {
        return true;
      }
      const indices = data.days.map((day) => day.orderIndex);
      return new Set(indices).size === indices.length;
    },
    {
      message: 'Los índices de orden de los días de la rutina no pueden repetirse.',
      path: ['days'],
    },
  );
export type UpdateRoutineRequest = z.infer<typeof UpdateRoutineRequestSchema>;

export const CloneRoutineRequestSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120).optional(),
  setActive: z.boolean().default(false),
});
export type CloneRoutineRequest = z.infer<typeof CloneRoutineRequestSchema>;

export const RoutineDayExerciseDtoSchema = z.object({
  id: z.string().uuid(),
  routineDayId: z.string().uuid(),
  exerciseId: z.string().uuid(),
  orderIndex: z.number().int().min(0),
  targetSets: z.number().int(),
  targetRepsMin: z.number().int(),
  targetRepsMax: z.number().int(),
  restSeconds: z.number().int(),
  notes: z.string().nullable(),
});
export type RoutineDayExerciseDto = z.infer<typeof RoutineDayExerciseDtoSchema>;

export const RoutineDayDtoSchema = z.object({
  id: z.string().uuid(),
  routineId: z.string().uuid(),
  name: z.string(),
  orderIndex: z.number().int().min(0),
  scheduledWeekday: RoutineWeekdaySchema.nullable().default(null),
  exercises: z.array(RoutineDayExerciseDtoSchema),
});
export type RoutineDayDto = z.infer<typeof RoutineDayDtoSchema>;

export const RoutineDtoSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid().nullable(),
  slug: z.string().nullable(),
  name: z.string(),
  description: z.string().nullable(),
  isTemplate: z.boolean(),
  isActive: z.boolean(),
  archivedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  days: z.array(RoutineDayDtoSchema),
});
export type RoutineDto = z.infer<typeof RoutineDtoSchema>;

export const RoutinesListResponseSchema = z.object({
  items: z.array(RoutineDtoSchema),
});
export type RoutinesListResponse = z.infer<typeof RoutinesListResponseSchema>;
