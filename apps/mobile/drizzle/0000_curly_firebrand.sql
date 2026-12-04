CREATE TABLE `exercise_secondary_muscles` (
	`exercise_id` text NOT NULL,
	`muscle_group` text NOT NULL,
	PRIMARY KEY(`exercise_id`, `muscle_group`),
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `local_exercise_secondary_muscles_group_idx` ON `exercise_secondary_muscles` (`muscle_group`);--> statement-breakpoint
CREATE TABLE `exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`slug` text,
	`name` text NOT NULL,
	`primary_muscle_group` text NOT NULL,
	`exercise_type` text NOT NULL,
	`equipment` text NOT NULL,
	`description` text,
	`archived_at` text,
	`sync_status` text DEFAULT 'SYNCED' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `exercises_slug_unique` ON `exercises` (`slug`);--> statement-breakpoint
CREATE INDEX `local_exercises_user_id_idx` ON `exercises` (`user_id`);--> statement-breakpoint
CREATE INDEX `local_exercises_primary_muscle_idx` ON `exercises` (`primary_muscle_group`);--> statement-breakpoint
CREATE TABLE `sync_queue` (
	`id` text PRIMARY KEY NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text NOT NULL,
	`operation` text NOT NULL,
	`payload_json` text NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`last_error` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `sync_queue_status_created_idx` ON `sync_queue` (`status`,`created_at`);