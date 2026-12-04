CREATE TABLE `routine_day_exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`routine_day_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`order_index` integer NOT NULL,
	`target_sets` integer NOT NULL,
	`target_reps_min` integer NOT NULL,
	`target_reps_max` integer NOT NULL,
	`rest_seconds` integer DEFAULT 90 NOT NULL,
	`notes` text,
	FOREIGN KEY (`routine_day_id`) REFERENCES `routine_days`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `local_routine_day_exercises_day_idx` ON `routine_day_exercises` (`routine_day_id`,`order_index`);--> statement-breakpoint
CREATE TABLE `routine_days` (
	`id` text PRIMARY KEY NOT NULL,
	`routine_id` text NOT NULL,
	`name` text NOT NULL,
	`order_index` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`routine_id`) REFERENCES `routines`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `local_routine_days_routine_idx` ON `routine_days` (`routine_id`,`order_index`);--> statement-breakpoint
CREATE TABLE `routines` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`slug` text,
	`name` text NOT NULL,
	`description` text,
	`is_template` integer DEFAULT false NOT NULL,
	`is_active` integer DEFAULT false NOT NULL,
	`archived_at` text,
	`sync_status` text DEFAULT 'SYNCED' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `routines_slug_unique` ON `routines` (`slug`);--> statement-breakpoint
CREATE INDEX `local_routines_user_id_idx` ON `routines` (`user_id`);