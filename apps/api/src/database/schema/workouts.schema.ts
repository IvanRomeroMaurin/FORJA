import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { WORKOUT_LIMITS, generateUuidV7 } from '@forja/domain';
import { users } from './auth.schema';
import { exercises } from './exercises.schema';
import { routineDays, routines } from './routines.schema';

export const workoutSessions = pgTable(
  'workout_sessions',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    routineId: uuid('routine_id').references(() => routines.id, { onDelete: 'set null' }),
    routineDayId: uuid('routine_day_id').references(() => routineDays.id, { onDelete: 'set null' }),
    title: varchar('title', { length: 120 }).notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    finishedAt: timestamp('finished_at', { withTimezone: true }).notNull(),
    durationMinutes: integer('duration_minutes').notNull(),
    rpe: smallint('rpe'),
    bodyWeightKgSnapshot: numeric('body_weight_kg_snapshot', { precision: 5, scale: 2 }),
    totalEffectiveVolumeKg: numeric('total_effective_volume_kg', { precision: 10, scale: 2 })
      .notNull()
      .default('0'),
    estimatedCaloriesKcal: integer('estimated_calories_kcal').notNull().default(0),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('workout_sessions_user_finished_idx').on(table.userId, table.finishedAt),
    check('chk_workout_sessions_title_non_empty', sql`char_length(btrim(${table.title})) >= 1`),
    check('chk_workout_sessions_time_range', sql`${table.finishedAt} >= ${table.startedAt}`),
    check('chk_workout_sessions_duration_non_negative', sql`${table.durationMinutes} >= 0`),
    check(
      'chk_workout_sessions_rpe_range',
      sql`${table.rpe} IS NULL OR (${table.rpe} BETWEEN 1 AND 10)`,
    ),
    check('chk_workout_sessions_volume_non_negative', sql`${table.totalEffectiveVolumeKg} >= 0`),
    check('chk_workout_sessions_calories_non_negative', sql`${table.estimatedCaloriesKcal} >= 0`),
  ],
);

export const workoutSessionExercises = pgTable(
  'workout_session_exercises',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    workoutSessionId: uuid('workout_session_id')
      .notNull()
      .references(() => workoutSessions.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'restrict' }),
    orderIndex: smallint('order_index').notNull(),
    restSeconds: smallint('rest_seconds').notNull().default(WORKOUT_LIMITS.defaultRestSeconds),
    notes: text('notes'),
  },
  (table) => [
    uniqueIndex('workout_session_exercises_session_order_uidx').on(
      table.workoutSessionId,
      table.orderIndex,
    ),
    index('workout_session_exercises_exercise_id_idx').on(table.exerciseId),
    check('chk_workout_session_exercises_order_non_negative', sql`${table.orderIndex} >= 0`),
    check(
      'chk_workout_session_exercises_rest_seconds',
      sql`${table.restSeconds} BETWEEN 15 AND 600`,
    ),
  ],
);

export const workoutSets = pgTable(
  'workout_sets',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    workoutSessionExerciseId: uuid('workout_session_exercise_id')
      .notNull()
      .references(() => workoutSessionExercises.id, { onDelete: 'cascade' }),
    setNumber: smallint('set_number').notNull(),
    setType: varchar('set_type', { length: 20 }).notNull(),
    weightKg: numeric('weight_kg', { precision: 6, scale: 2 }).notNull(),
    reps: smallint('reps').notNull(),
    completed: boolean('completed').notNull().default(true),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('workout_sets_exercise_set_number_uidx').on(
      table.workoutSessionExerciseId,
      table.setNumber,
    ),
    check('chk_workout_sets_set_number_positive', sql`${table.setNumber} >= 1`),
    check(
      'chk_workout_sets_type',
      sql`${table.setType} IN ('CALENTAMIENTO', 'EFECTIVA', 'DROPSET', 'FALLO')`,
    ),
    check('chk_workout_sets_weight_range', sql`${table.weightKg} BETWEEN 0 AND 1000`),
    check('chk_workout_sets_reps_range', sql`${table.reps} BETWEEN 1 AND 200`),
  ],
);

export const personalRecords = pgTable(
  'personal_records',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'restrict' }),
    recordType: varchar('record_type', { length: 24 }).notNull(),
    value: numeric('value', { precision: 7, scale: 2 }).notNull(),
    workoutSetId: uuid('workout_set_id')
      .notNull()
      .references(() => workoutSets.id, { onDelete: 'cascade' }),
    workoutSessionId: uuid('workout_session_id')
      .notNull()
      .references(() => workoutSessions.id, { onDelete: 'cascade' }),
    achievedAt: timestamp('achieved_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('personal_records_user_exercise_type_uidx').on(
      table.userId,
      table.exerciseId,
      table.recordType,
    ),
    index('personal_records_user_id_idx').on(table.userId),
    check(
      'chk_personal_records_type',
      sql`${table.recordType} IN ('MAX_WEIGHT', 'MAX_ESTIMATED_1RM')`,
    ),
    check('chk_personal_records_value_positive', sql`${table.value} > 0`),
  ],
);

export type WorkoutSessionRow = typeof workoutSessions.$inferSelect;
export type WorkoutSessionExerciseRow = typeof workoutSessionExercises.$inferSelect;
export type WorkoutSetRow = typeof workoutSets.$inferSelect;
export type PersonalRecordRow = typeof personalRecords.$inferSelect;
