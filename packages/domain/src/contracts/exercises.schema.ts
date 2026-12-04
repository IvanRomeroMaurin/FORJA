import { z } from 'zod';
import {
  EquipmentTypeSchema,
  ExerciseTypeSchema,
  MuscleGroupSchema,
} from '../enums/training.enums';

const SecondaryMuscleGroupsSchema = z
  .array(MuscleGroupSchema)
  .max(6, 'Un ejercicio puede tener como máximo 6 grupos musculares secundarios.')
  .refine((groups) => new Set(groups).size === groups.length, {
    message: 'Los grupos musculares secundarios no pueden repetirse.',
  });

export const ExerciseSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid().nullable(),
  slug: z.string().min(1).max(120).nullable(),
  name: z.string().min(2).max(120),
  primaryMuscleGroup: MuscleGroupSchema,
  secondaryMuscleGroups: SecondaryMuscleGroupsSchema,
  exerciseType: ExerciseTypeSchema,
  equipment: EquipmentTypeSchema,
  description: z.string().max(500).nullable(),
  archivedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type ExerciseDto = z.infer<typeof ExerciseSchema>;

export const CreateCustomExerciseRequestSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z
      .string()
      .trim()
      .min(2, 'El nombre del ejercicio debe tener al menos 2 caracteres.')
      .max(120, 'El nombre del ejercicio no puede superar los 120 caracteres.'),
    primaryMuscleGroup: MuscleGroupSchema,
    secondaryMuscleGroups: SecondaryMuscleGroupsSchema.default([]),
    exerciseType: ExerciseTypeSchema,
    equipment: EquipmentTypeSchema,
    description: z
      .string()
      .trim()
      .max(500, 'La descripción no puede superar los 500 caracteres.')
      .nullable()
      .optional(),
  })
  .refine((data) => !data.secondaryMuscleGroups.includes(data.primaryMuscleGroup), {
    message: 'El grupo muscular principal no puede repetirse en los secundarios.',
    path: ['secondaryMuscleGroups'],
  });
export type CreateCustomExerciseRequest = z.infer<typeof CreateCustomExerciseRequestSchema>;

export const UpdateCustomExerciseRequestSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'El nombre del ejercicio debe tener al menos 2 caracteres.')
      .max(120, 'El nombre del ejercicio no puede superar los 120 caracteres.')
      .optional(),
    primaryMuscleGroup: MuscleGroupSchema.optional(),
    secondaryMuscleGroups: SecondaryMuscleGroupsSchema.optional(),
    exerciseType: ExerciseTypeSchema.optional(),
    equipment: EquipmentTypeSchema.optional(),
    description: z
      .string()
      .trim()
      .max(500, 'La descripción no puede superar los 500 caracteres.')
      .nullable()
      .optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Debés enviar al menos un campo para actualizar el ejercicio.',
  })
  .refine(
    (data) =>
      !data.primaryMuscleGroup ||
      !data.secondaryMuscleGroups ||
      !data.secondaryMuscleGroups.includes(data.primaryMuscleGroup),
    {
      message: 'El grupo muscular principal no puede repetirse en los secundarios.',
      path: ['secondaryMuscleGroups'],
    },
  );
export type UpdateCustomExerciseRequest = z.infer<typeof UpdateCustomExerciseRequestSchema>;

export const ListExercisesQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  muscleGroup: MuscleGroupSchema.optional(),
  exerciseType: ExerciseTypeSchema.optional(),
  equipment: EquipmentTypeSchema.optional(),
  includeArchived: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((value) => value === true || value === 'true')
    .optional(),
});
export type ListExercisesQuery = z.infer<typeof ListExercisesQuerySchema>;

export const ExercisesListResponseSchema = z.object({
  items: z.array(ExerciseSchema),
});
export type ExercisesListResponse = z.infer<typeof ExercisesListResponseSchema>;
