import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { type CardioRoutePoint, generateUuidV7 } from '@forja/domain';
import { users } from './auth.schema';

export const cardioSessions = pgTable(
  'cardio_sessions',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    discipline: varchar('discipline', { length: 16 }).notNull(),
    mode: varchar('mode', { length: 8 }).notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    durationSeconds: integer('duration_seconds').notNull(),
    distanceKm: numeric('distance_km', { precision: 6, scale: 2 }),
    rpe: smallint('rpe'),
    bodyWeightKgSnapshot: numeric('body_weight_kg_snapshot', { precision: 5, scale: 2 }),
    estimatedCaloriesKcal: integer('estimated_calories_kcal').notNull().default(0),
    notes: text('notes'),
    routePoints: jsonb('route_points').$type<CardioRoutePoint[]>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('cardio_sessions_user_started_idx').on(table.userId, table.startedAt),
    check(
      'chk_cardio_sessions_discipline',
      sql`${table.discipline} IN ('CAMINATA', 'TROTE', 'SPRINT', 'CICLISMO', 'NATACION')`,
    ),
    check('chk_cardio_sessions_mode', sql`${table.mode} IN ('LIVE', 'MANUAL')`),
    check('chk_cardio_sessions_duration_range', sql`${table.durationSeconds} BETWEEN 1 AND 86400`),
    check(
      'chk_cardio_sessions_distance_range',
      sql`${table.distanceKm} IS NULL OR (${table.distanceKm} BETWEEN 0 AND 500)`,
    ),
    check(
      'chk_cardio_sessions_rpe_range',
      sql`${table.rpe} IS NULL OR (${table.rpe} BETWEEN 1 AND 10)`,
    ),
    check('chk_cardio_sessions_calories_non_negative', sql`${table.estimatedCaloriesKcal} >= 0`),
  ],
);

export const cardioIntervals = pgTable(
  'cardio_intervals',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    cardioSessionId: uuid('cardio_session_id')
      .notNull()
      .references(() => cardioSessions.id, { onDelete: 'cascade' }),
    orderIndex: smallint('order_index').notNull(),
    kind: varchar('kind', { length: 8 }).notNull(),
    durationSeconds: integer('duration_seconds').notNull(),
    distanceMeters: integer('distance_meters'),
  },
  (table) => [
    uniqueIndex('cardio_intervals_session_order_uidx').on(table.cardioSessionId, table.orderIndex),
    check('chk_cardio_intervals_order_non_negative', sql`${table.orderIndex} >= 0`),
    check('chk_cardio_intervals_kind', sql`${table.kind} IN ('EFFORT', 'REST')`),
    check('chk_cardio_intervals_duration_positive', sql`${table.durationSeconds} >= 1`),
    check(
      'chk_cardio_intervals_distance_non_negative',
      sql`${table.distanceMeters} IS NULL OR ${table.distanceMeters} >= 0`,
    ),
  ],
);

export const dailyStepLogs = pgTable(
  'daily_step_logs',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date('date', { mode: 'string' }).notNull(),
    steps: integer('steps').notNull(),
    source: varchar('source', { length: 16 }).notNull(),
    distanceKm: numeric('distance_km', { precision: 7, scale: 2 }).notNull().default('0'),
    estimatedCaloriesKcal: integer('estimated_calories_kcal').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('daily_step_logs_user_date_uidx').on(table.userId, table.date),
    check('chk_daily_step_logs_steps_range', sql`${table.steps} BETWEEN 0 AND 200000`),
    check(
      'chk_daily_step_logs_source',
      sql`${table.source} IN ('MANUAL', 'HEALTH_CONNECT', 'DEVICE_SENSOR')`,
    ),
    check('chk_daily_step_logs_calories_non_negative', sql`${table.estimatedCaloriesKcal} >= 0`),
  ],
);

export type CardioSessionRow = typeof cardioSessions.$inferSelect;
export type CardioIntervalRow = typeof cardioIntervals.$inferSelect;
export type DailyStepLogRow = typeof dailyStepLogs.$inferSelect;
