import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { ROUTINE_DEFAULT_REST_SECONDS, generateUuidV7 } from '@forja/domain';
import { users } from './auth.schema';
import { exercises } from './exercises.schema';

export const routines = pgTable(
  'routines',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    slug: varchar('slug', { length: 120 }).unique(),
    name: varchar('name', { length: 120 }).notNull(),
    description: text('description'),
    isTemplate: boolean('is_template').notNull().default(false),
    isActive: boolean('is_active').notNull().default(false),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('routines_user_id_idx').on(table.userId),
    // Garantiza a nivel PostgreSQL que cada usuario tenga como máximo una rutina activa.
    uniqueIndex('routines_one_active_per_user_uidx')
      .on(table.userId)
      .where(sql`${table.isActive} = true AND ${table.archivedAt} IS NULL`),
    check('chk_routines_name_length', sql`char_length(btrim(${table.name})) >= 2`),
    check(
      'chk_routines_template_ownership',
      sql`(${table.isTemplate} = true AND ${table.userId} IS NULL AND ${table.slug} IS NOT NULL AND ${table.isActive} = false) OR (${table.isTemplate} = false AND ${table.userId} IS NOT NULL AND ${table.slug} IS NULL)`,
    ),
    check(
      'chk_routines_archived_not_active',
      sql`${table.archivedAt} IS NULL OR ${table.isActive} = false`,
    ),
  ],
);

export const routineDays = pgTable(
  'routine_days',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    routineId: uuid('routine_id')
      .notNull()
      .references(() => routines.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 100 }).notNull(),
    orderIndex: smallint('order_index').notNull(),
    scheduledWeekday: smallint('scheduled_weekday'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('routine_days_routine_order_uidx').on(table.routineId, table.orderIndex),
    check('chk_routine_days_name_length', sql`char_length(btrim(${table.name})) >= 2`),
    check('chk_routine_days_order_non_negative', sql`${table.orderIndex} >= 0`),
    check(
      'chk_routine_days_scheduled_weekday',
      sql`${table.scheduledWeekday} IS NULL OR ${table.scheduledWeekday} BETWEEN 1 AND 7`,
    ),
  ],
);

export const routineDayExercises = pgTable(
  'routine_day_exercises',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    routineDayId: uuid('routine_day_id')
      .notNull()
      .references(() => routineDays.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'restrict' }),
    orderIndex: smallint('order_index').notNull(),
    targetSets: smallint('target_sets').notNull(),
    targetRepsMin: smallint('target_reps_min').notNull(),
    targetRepsMax: smallint('target_reps_max').notNull(),
    restSeconds: smallint('rest_seconds').notNull().default(ROUTINE_DEFAULT_REST_SECONDS),
    notes: text('notes'),
  },
  (table) => [
    uniqueIndex('routine_day_exercises_day_order_uidx').on(table.routineDayId, table.orderIndex),
    index('routine_day_exercises_exercise_id_idx').on(table.exerciseId),
    check('chk_routine_day_exercises_order_non_negative', sql`${table.orderIndex} >= 0`),
    check('chk_routine_day_exercises_target_sets', sql`${table.targetSets} BETWEEN 1 AND 20`),
    check('chk_routine_day_exercises_reps_min', sql`${table.targetRepsMin} BETWEEN 1 AND 200`),
    check(
      'chk_routine_day_exercises_reps_max',
      sql`${table.targetRepsMax} BETWEEN 1 AND 200 AND ${table.targetRepsMax} >= ${table.targetRepsMin}`,
    ),
    check('chk_routine_day_exercises_rest_seconds', sql`${table.restSeconds} BETWEEN 15 AND 600`),
  ],
);

export type RoutineRow = typeof routines.$inferSelect;
export type RoutineDayRow = typeof routineDays.$inferSelect;
export type RoutineDayExerciseRow = typeof routineDayExercises.$inferSelect;
