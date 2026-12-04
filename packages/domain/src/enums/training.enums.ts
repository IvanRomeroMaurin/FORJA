import { z } from 'zod';

export const MUSCLE_GROUPS = [
  'PECHO',
  'ESPALDA',
  'HOMBROS',
  'BICEPS',
  'TRICEPS',
  'ANTEBRAZOS',
  'ABDOMEN',
  'CUADRICEPS',
  'ISQUIOTIBIALES',
  'GLUTEOS',
  'GEMELOS',
  'CUERPO_COMPLETO',
] as const;
export const MuscleGroupSchema = z.enum(MUSCLE_GROUPS);
export type MuscleGroup = z.infer<typeof MuscleGroupSchema>;

export const EXERCISE_TYPES = ['COMPUESTO', 'AISLAMIENTO'] as const;
export const ExerciseTypeSchema = z.enum(EXERCISE_TYPES);
export type ExerciseType = z.infer<typeof ExerciseTypeSchema>;

export const EQUIPMENT_TYPES = [
  'BARRA',
  'MANCUERNAS',
  'MAQUINA',
  'POLEA',
  'PESO_CORPORAL',
  'KETTLEBELL',
  'BANDA',
  'OTRO',
] as const;
export const EquipmentTypeSchema = z.enum(EQUIPMENT_TYPES);
export type EquipmentType = z.infer<typeof EquipmentTypeSchema>;

export const SET_TYPES = ['CALENTAMIENTO', 'EFECTIVA', 'DROPSET', 'FALLO'] as const;
export const SetTypeSchema = z.enum(SET_TYPES);
export type SetType = z.infer<typeof SetTypeSchema>;

export const CARDIO_DISCIPLINES = ['CAMINATA', 'TROTE', 'SPRINT', 'CICLISMO', 'NATACION'] as const;
export const CardioDisciplineSchema = z.enum(CARDIO_DISCIPLINES);
export type CardioDiscipline = z.infer<typeof CardioDisciplineSchema>;

export const BIOLOGICAL_SEXES = ['MASCULINO', 'FEMENINO'] as const;
export const BiologicalSexSchema = z.enum(BIOLOGICAL_SEXES);
export type BiologicalSex = z.infer<typeof BiologicalSexSchema>;

export const ACTIVITY_LEVELS = ['SEDENTARIO', 'MODERADO', 'ACTIVO'] as const;
export const ActivityLevelSchema = z.enum(ACTIVITY_LEVELS);
export type ActivityLevel = z.infer<typeof ActivityLevelSchema>;

export const WEIGHT_UNITS = ['kg', 'lb'] as const;
export const WeightUnitSchema = z.enum(WEIGHT_UNITS);
export type WeightUnit = z.infer<typeof WeightUnitSchema>;

export const DISTANCE_UNITS = ['km', 'mi'] as const;
export const DistanceUnitSchema = z.enum(DISTANCE_UNITS);
export type DistanceUnit = z.infer<typeof DistanceUnitSchema>;
