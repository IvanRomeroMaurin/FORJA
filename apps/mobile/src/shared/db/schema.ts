import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { EquipmentType, ExerciseType, MuscleGroup } from '@forja/domain';

export type SyncQueueStatus = 'PENDING' | 'FAILED';
export type SyncOperation = 'CREATE' | 'UPDATE' | 'ARCHIVE' | 'DELETE';
export type LocalSyncStatus = 'SYNCED' | 'PENDING';

export const syncQueue = sqliteTable(
  'sync_queue',
  {
    id: text('id').primaryKey(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    operation: text('operation').$type<SyncOperation>().notNull(),
    payloadJson: text('payload_json').notNull(),
    status: text('status').$type<SyncQueueStatus>().notNull().default('PENDING'),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('sync_queue_status_created_idx').on(table.status, table.createdAt)],
);

export const localExercises = sqliteTable(
  'exercises',
  {
    id: text('id').primaryKey(),
    userId: text('user_id'),
    slug: text('slug').unique(),
    name: text('name').notNull(),
    primaryMuscleGroup: text('primary_muscle_group').$type<MuscleGroup>().notNull(),
    exerciseType: text('exercise_type').$type<ExerciseType>().notNull(),
    equipment: text('equipment').$type<EquipmentType>().notNull(),
    description: text('description'),
    archivedAt: text('archived_at'),
    syncStatus: text('sync_status').$type<LocalSyncStatus>().notNull().default('SYNCED'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('local_exercises_user_id_idx').on(table.userId),
    index('local_exercises_primary_muscle_idx').on(table.primaryMuscleGroup),
  ],
);

export const localExerciseSecondaryMuscles = sqliteTable(
  'exercise_secondary_muscles',
  {
    exerciseId: text('exercise_id')
      .notNull()
      .references(() => localExercises.id, { onDelete: 'cascade' }),
    muscleGroup: text('muscle_group').$type<MuscleGroup>().notNull(),
  },
  (table) => [
    primaryKey({
      name: 'local_exercise_secondary_muscles_pkey',
      columns: [table.exerciseId, table.muscleGroup],
    }),
    index('local_exercise_secondary_muscles_group_idx').on(table.muscleGroup),
  ],
);

export const localRoutines = sqliteTable(
  'routines',
  {
    id: text('id').primaryKey(),
    userId: text('user_id'),
    slug: text('slug').unique(),
    name: text('name').notNull(),
    description: text('description'),
    isTemplate: integer('is_template', { mode: 'boolean' }).notNull().default(false),
    isActive: integer('is_active', { mode: 'boolean' }).notNull().default(false),
    archivedAt: text('archived_at'),
    syncStatus: text('sync_status').$type<LocalSyncStatus>().notNull().default('SYNCED'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('local_routines_user_id_idx').on(table.userId)],
);

export const localRoutineDays = sqliteTable(
  'routine_days',
  {
    id: text('id').primaryKey(),
    routineId: text('routine_id')
      .notNull()
      .references(() => localRoutines.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    orderIndex: integer('order_index').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('local_routine_days_routine_idx').on(table.routineId, table.orderIndex)],
);

export const localRoutineDayExercises = sqliteTable(
  'routine_day_exercises',
  {
    id: text('id').primaryKey(),
    routineDayId: text('routine_day_id')
      .notNull()
      .references(() => localRoutineDays.id, { onDelete: 'cascade' }),
    exerciseId: text('exercise_id')
      .notNull()
      .references(() => localExercises.id, { onDelete: 'restrict' }),
    orderIndex: integer('order_index').notNull(),
    targetSets: integer('target_sets').notNull(),
    targetRepsMin: integer('target_reps_min').notNull(),
    targetRepsMax: integer('target_reps_max').notNull(),
    restSeconds: integer('rest_seconds').notNull().default(90),
    notes: text('notes'),
  },
  (table) => [
    index('local_routine_day_exercises_day_idx').on(table.routineDayId, table.orderIndex),
  ],
);
