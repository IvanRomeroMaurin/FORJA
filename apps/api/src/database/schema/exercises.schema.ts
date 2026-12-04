import { sql } from 'drizzle-orm';
import {
  check,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import {
  EQUIPMENT_TYPES,
  type EquipmentType,
  EXERCISE_TYPES,
  type ExerciseType,
  MUSCLE_GROUPS,
  type MuscleGroup,
  generateUuidV7,
} from '@forja/domain';
import { users } from './auth.schema';

function toSqlInList(values: readonly string[]) {
  return sql.raw(values.map((value) => `'${value}'`).join(', '));
}

export const exercises = pgTable(
  'exercises',
  {
    id: uuid('id')
      .primaryKey()
      .$defaultFn(() => generateUuidV7()),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    slug: varchar('slug', { length: 120 }).unique(),
    name: varchar('name', { length: 120 }).notNull(),
    primaryMuscleGroup: varchar('primary_muscle_group', { length: 32 })
      .$type<MuscleGroup>()
      .notNull(),
    exerciseType: varchar('exercise_type', { length: 24 }).$type<ExerciseType>().notNull(),
    equipment: varchar('equipment', { length: 24 }).$type<EquipmentType>().notNull(),
    description: text('description'),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('exercises_user_id_idx').on(table.userId),
    index('exercises_primary_muscle_idx').on(table.primaryMuscleGroup),
    index('exercises_type_equipment_idx').on(table.exerciseType, table.equipment),
    check('chk_exercises_name_length', sql`char_length(btrim(${table.name})) >= 2`),
    // Ejercicios globales tienen slug obligatorio; ejercicios custom pertenecen a un userId y no usan slug global.
    check(
      'chk_exercises_global_slug_invariant',
      sql`(${table.userId} IS NULL AND ${table.slug} IS NOT NULL) OR (${table.userId} IS NOT NULL AND ${table.slug} IS NULL)`,
    ),
    check(
      'chk_exercises_primary_muscle_group',
      sql`${table.primaryMuscleGroup} IN (${toSqlInList(MUSCLE_GROUPS)})`,
    ),
    check('chk_exercises_type', sql`${table.exerciseType} IN (${toSqlInList(EXERCISE_TYPES)})`),
    check('chk_exercises_equipment', sql`${table.equipment} IN (${toSqlInList(EQUIPMENT_TYPES)})`),
  ],
);

export const exerciseSecondaryMuscles = pgTable(
  'exercise_secondary_muscles',
  {
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'cascade' }),
    muscleGroup: varchar('muscle_group', { length: 32 }).$type<MuscleGroup>().notNull(),
  },
  (table) => [
    primaryKey({
      name: 'exercise_secondary_muscles_pkey',
      columns: [table.exerciseId, table.muscleGroup],
    }),
    index('exercise_secondary_muscles_group_idx').on(table.muscleGroup),
    check(
      'chk_exercise_secondary_muscles_group',
      sql`${table.muscleGroup} IN (${toSqlInList(MUSCLE_GROUPS)})`,
    ),
  ],
);

export type ExerciseRow = typeof exercises.$inferSelect;
export type NewExerciseRow = typeof exercises.$inferInsert;
export type ExerciseSecondaryMuscleRow = typeof exerciseSecondaryMuscles.$inferSelect;
