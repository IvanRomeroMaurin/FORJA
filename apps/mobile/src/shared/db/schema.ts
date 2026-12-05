import {
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';
import type {
  CardioDiscipline,
  CardioIntervalKind,
  CardioMode,
  EquipmentType,
  ExerciseType,
  MuscleGroup,
  PersonalRecordType,
  SetType,
  StepSource,
  WorkoutSessionStatus,
} from '@forja/domain';

export type SyncQueueStatus = 'PENDING' | 'FAILED';
export type SyncOperation = 'CREATE' | 'UPDATE' | 'ARCHIVE' | 'DELETE';
export type CardioLocalStatus = 'IN_PROGRESS' | 'COMPLETED';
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
    scheduledWeekday: integer('scheduled_weekday'),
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

export const localWorkoutSessions = sqliteTable(
  'workout_sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    routineId: text('routine_id'),
    routineDayId: text('routine_day_id'),
    title: text('title').notNull(),
    status: text('status').$type<WorkoutSessionStatus>().notNull().default('IN_PROGRESS'),
    startedAt: text('started_at').notNull(),
    finishedAt: text('finished_at'),
    durationMinutes: integer('duration_minutes').notNull().default(0),
    rpe: integer('rpe'),
    bodyWeightKgSnapshot: real('body_weight_kg_snapshot'),
    totalEffectiveVolumeKg: real('total_effective_volume_kg').notNull().default(0),
    estimatedCaloriesKcal: integer('estimated_calories_kcal').notNull().default(0),
    notes: text('notes'),
    restTimerEndsAt: text('rest_timer_ends_at'),
    restTimerDurationSeconds: integer('rest_timer_duration_seconds'),
    syncStatus: text('sync_status').$type<LocalSyncStatus>().notNull().default('PENDING'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('local_workout_sessions_user_status_idx').on(table.userId, table.status),
    index('local_workout_sessions_user_finished_idx').on(table.userId, table.finishedAt),
  ],
);

export const localWorkoutSessionExercises = sqliteTable(
  'workout_session_exercises',
  {
    id: text('id').primaryKey(),
    workoutSessionId: text('workout_session_id')
      .notNull()
      .references(() => localWorkoutSessions.id, { onDelete: 'cascade' }),
    exerciseId: text('exercise_id')
      .notNull()
      .references(() => localExercises.id, { onDelete: 'restrict' }),
    orderIndex: integer('order_index').notNull(),
    restSeconds: integer('rest_seconds').notNull().default(90),
    notes: text('notes'),
  },
  (table) => [
    index('local_workout_exercises_session_idx').on(table.workoutSessionId, table.orderIndex),
    index('local_workout_exercises_exercise_idx').on(table.exerciseId),
  ],
);

export const localWorkoutSets = sqliteTable(
  'workout_sets',
  {
    id: text('id').primaryKey(),
    workoutSessionExerciseId: text('workout_session_exercise_id')
      .notNull()
      .references(() => localWorkoutSessionExercises.id, { onDelete: 'cascade' }),
    setNumber: integer('set_number').notNull(),
    setType: text('set_type').$type<SetType>().notNull().default('EFECTIVA'),
    weightKg: real('weight_kg').notNull().default(0),
    reps: integer('reps').notNull().default(10),
    completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
    completedAt: text('completed_at'),
  },
  (table) => [
    index('local_workout_sets_exercise_idx').on(table.workoutSessionExerciseId, table.setNumber),
  ],
);

export const localPersonalRecords = sqliteTable(
  'personal_records',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    exerciseId: text('exercise_id').notNull(),
    recordType: text('record_type').$type<PersonalRecordType>().notNull(),
    value: real('value').notNull(),
    workoutSetId: text('workout_set_id').notNull(),
    workoutSessionId: text('workout_session_id').notNull(),
    achievedAt: text('achieved_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('local_personal_records_user_ex_idx').on(table.userId, table.exerciseId)],
);

export const localCardioSessions = sqliteTable(
  'cardio_sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    discipline: text('discipline').$type<CardioDiscipline>().notNull(),
    mode: text('mode').$type<CardioMode>().notNull(),
    status: text('status').$type<CardioLocalStatus>().notNull().default('COMPLETED'),
    startedAt: text('started_at').notNull(),
    durationSeconds: integer('duration_seconds').notNull().default(0),
    // Reloj del modo en vivo: segundos acumulados + marca de la última reanudación (null = en pausa).
    // Guardar timestamps y no un contador permite recuperar el cronómetro exacto tras un cierre de app.
    clockBaseSeconds: integer('clock_base_seconds').notNull().default(0),
    clockResumedAt: text('clock_resumed_at'),
    openIntervalKind: text('open_interval_kind').$type<CardioIntervalKind>(),
    openIntervalStartSeconds: integer('open_interval_start_seconds'),
    effortMeters: integer('effort_meters'),
    // Estado del GPS. Lo escribe la tarea de segundo plano, que puede correr sin la UI viva;
    // por eso el guardado normal de la sesión nunca pisa estas columnas.
    gpsEnabled: integer('gps_enabled', { mode: 'boolean' }).notNull().default(false),
    gpsDistanceMeters: real('gps_distance_meters').notNull().default(0),
    gpsLastLat: real('gps_last_lat'),
    gpsLastLon: real('gps_last_lon'),
    gpsLastTimestampMs: integer('gps_last_timestamp_ms'),
    gpsLastAccuracyMeters: real('gps_last_accuracy_meters'),
    // Puntos aceptados del recorrido GPS en JSON para dibujar mapa de ruta y parciales por km offline.
    routePointsJson: text('route_points_json'),
    distanceKm: real('distance_km'),
    rpe: integer('rpe'),
    bodyWeightKgSnapshot: real('body_weight_kg_snapshot'),
    estimatedCaloriesKcal: integer('estimated_calories_kcal').notNull().default(0),
    notes: text('notes'),
    syncStatus: text('sync_status').$type<LocalSyncStatus>().notNull().default('PENDING'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('local_cardio_sessions_user_status_idx').on(table.userId, table.status),
    index('local_cardio_sessions_user_started_idx').on(table.userId, table.startedAt),
  ],
);

export const localCardioIntervals = sqliteTable(
  'cardio_intervals',
  {
    id: text('id').primaryKey(),
    cardioSessionId: text('cardio_session_id')
      .notNull()
      .references(() => localCardioSessions.id, { onDelete: 'cascade' }),
    orderIndex: integer('order_index').notNull(),
    kind: text('kind').$type<CardioIntervalKind>().notNull(),
    durationSeconds: integer('duration_seconds').notNull(),
    distanceMeters: integer('distance_meters'),
  },
  (table) => [
    index('local_cardio_intervals_session_idx').on(table.cardioSessionId, table.orderIndex),
  ],
);

export const localDailyStepLogs = sqliteTable(
  'daily_step_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull(),
    date: text('date').notNull(),
    steps: integer('steps').notNull(),
    source: text('source').$type<StepSource>().notNull().default('MANUAL'),
    distanceKm: real('distance_km').notNull().default(0),
    estimatedCaloriesKcal: integer('estimated_calories_kcal').notNull().default(0),
    syncStatus: text('sync_status').$type<LocalSyncStatus>().notNull().default('PENDING'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [uniqueIndex('local_daily_step_logs_user_date_uidx').on(table.userId, table.date)],
);
