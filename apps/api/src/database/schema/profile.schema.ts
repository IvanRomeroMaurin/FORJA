import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  smallint,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import {
  ACTIVITY_LEVELS,
  type ActivityLevel,
  BIOLOGICAL_SEXES,
  type BiologicalSex,
  DISTANCE_UNITS,
  type DistanceUnit,
  WEIGHT_UNITS,
  type WeightUnit,
  generateUuidV7,
} from '@forja/domain';
import { users } from './auth.schema';

function toSqlInList(values: readonly string[]) {
  return sql.raw(values.map((value) => `'${value}'`).join(', '));
}

export const userProfiles = pgTable(
  'user_profiles',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    birthDate: date('birth_date', { mode: 'string' }).notNull(),
    biologicalSex: varchar('biological_sex', { length: 16 }).$type<BiologicalSex>().notNull(),
    heightCm: smallint('height_cm').notNull(),
    activityLevel: varchar('activity_level', { length: 16 }).$type<ActivityLevel>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // La edad mínima de 13 años se valida en @forja/domain para evitar dependencia
    // de CURRENT_DATE y TimeZone de sesión en CHECK constraints de PostgreSQL.
    check('chk_user_profiles_birth_date_min', sql`${table.birthDate} >= DATE '1900-01-01'`),
    check(
      'chk_user_profiles_biological_sex',
      sql`${table.biologicalSex} IN (${toSqlInList(BIOLOGICAL_SEXES)})`,
    ),
    check('chk_user_profiles_height_cm', sql`${table.heightCm} BETWEEN 100 AND 250`),
    check(
      'chk_user_profiles_activity_level',
      sql`${table.activityLevel} IN (${toSqlInList(ACTIVITY_LEVELS)})`,
    ),
  ],
);

export const bodyWeightLogs = pgTable(
  'body_weight_logs',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    weightKg: numeric('weight_kg', { precision: 5, scale: 2 }).notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('body_weight_logs_user_recorded_idx').on(
      table.userId,
      table.recordedAt.desc(),
      table.createdAt.desc(),
    ),
    check(
      'chk_body_weight_logs_weight_kg',
      sql`${table.weightKg} >= 25 AND ${table.weightKg} <= 300`,
    ),
  ],
);

export const userPreferences = pgTable(
  'user_preferences',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    weightUnit: varchar('weight_unit', { length: 4 }).$type<WeightUnit>().notNull().default('kg'),
    distanceUnit: varchar('distance_unit', { length: 4 })
      .$type<DistanceUnit>()
      .notNull()
      .default('km'),
    dailyStepGoal: integer('daily_step_goal').notNull().default(8000),
    weeklyWorkoutDaysGoal: smallint('weekly_workout_days_goal').notNull().default(4),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'chk_user_preferences_weight_unit',
      sql`${table.weightUnit} IN (${toSqlInList(WEIGHT_UNITS)})`,
    ),
    check(
      'chk_user_preferences_distance_unit',
      sql`${table.distanceUnit} IN (${toSqlInList(DISTANCE_UNITS)})`,
    ),
    check(
      'chk_user_preferences_daily_step_goal',
      sql`${table.dailyStepGoal} BETWEEN 1000 AND 50000`,
    ),
    check(
      'chk_user_preferences_weekly_workout_days_goal',
      sql`${table.weeklyWorkoutDaysGoal} BETWEEN 1 AND 7`,
    ),
  ],
);

export type UserProfileRow = typeof userProfiles.$inferSelect;
export type NewUserProfileRow = typeof userProfiles.$inferInsert;
export type BodyWeightLogRow = typeof bodyWeightLogs.$inferSelect;
export type NewBodyWeightLogRow = typeof bodyWeightLogs.$inferInsert;
export type UserPreferencesRow = typeof userPreferences.$inferSelect;
export type NewUserPreferencesRow = typeof userPreferences.$inferInsert;
