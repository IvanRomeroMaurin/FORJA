CREATE TABLE `personal_records` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`record_type` text NOT NULL,
	`value` real NOT NULL,
	`workout_set_id` text NOT NULL,
	`workout_session_id` text NOT NULL,
	`achieved_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `local_personal_records_user_ex_idx` ON `personal_records` (`user_id`,`exercise_id`);--> statement-breakpoint
CREATE TABLE `workout_session_exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`workout_session_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`order_index` integer NOT NULL,
	`rest_seconds` integer DEFAULT 90 NOT NULL,
	`notes` text,
	FOREIGN KEY (`workout_session_id`) REFERENCES `workout_sessions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `local_workout_exercises_session_idx` ON `workout_session_exercises` (`workout_session_id`,`order_index`);--> statement-breakpoint
CREATE INDEX `local_workout_exercises_exercise_idx` ON `workout_session_exercises` (`exercise_id`);--> statement-breakpoint
CREATE TABLE `workout_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`routine_id` text,
	`routine_day_id` text,
	`title` text NOT NULL,
	`status` text DEFAULT 'IN_PROGRESS' NOT NULL,
	`started_at` text NOT NULL,
	`finished_at` text,
	`duration_minutes` integer DEFAULT 0 NOT NULL,
	`rpe` integer,
	`body_weight_kg_snapshot` real,
	`total_effective_volume_kg` real DEFAULT 0 NOT NULL,
	`estimated_calories_kcal` integer DEFAULT 0 NOT NULL,
	`notes` text,
	`rest_timer_ends_at` text,
	`rest_timer_duration_seconds` integer,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `local_workout_sessions_user_status_idx` ON `workout_sessions` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `local_workout_sessions_user_finished_idx` ON `workout_sessions` (`user_id`,`finished_at`);--> statement-breakpoint
CREATE TABLE `workout_sets` (
	`id` text PRIMARY KEY NOT NULL,
	`workout_session_exercise_id` text NOT NULL,
	`set_number` integer NOT NULL,
	`set_type` text DEFAULT 'EFECTIVA' NOT NULL,
	`weight_kg` real DEFAULT 0 NOT NULL,
	`reps` integer DEFAULT 10 NOT NULL,
	`completed` integer DEFAULT false NOT NULL,
	`completed_at` text,
	FOREIGN KEY (`workout_session_exercise_id`) REFERENCES `workout_session_exercises`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `local_workout_sets_exercise_idx` ON `workout_sets` (`workout_session_exercise_id`,`set_number`);