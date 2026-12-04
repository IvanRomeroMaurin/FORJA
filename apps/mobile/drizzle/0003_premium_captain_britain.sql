CREATE TABLE `cardio_intervals` (
	`id` text PRIMARY KEY NOT NULL,
	`cardio_session_id` text NOT NULL,
	`order_index` integer NOT NULL,
	`kind` text NOT NULL,
	`duration_seconds` integer NOT NULL,
	`distance_meters` integer,
	FOREIGN KEY (`cardio_session_id`) REFERENCES `cardio_sessions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `local_cardio_intervals_session_idx` ON `cardio_intervals` (`cardio_session_id`,`order_index`);--> statement-breakpoint
CREATE TABLE `cardio_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`discipline` text NOT NULL,
	`mode` text NOT NULL,
	`status` text DEFAULT 'COMPLETED' NOT NULL,
	`started_at` text NOT NULL,
	`duration_seconds` integer DEFAULT 0 NOT NULL,
	`clock_base_seconds` integer DEFAULT 0 NOT NULL,
	`clock_resumed_at` text,
	`open_interval_kind` text,
	`open_interval_start_seconds` integer,
	`effort_meters` integer,
	`distance_km` real,
	`rpe` integer,
	`body_weight_kg_snapshot` real,
	`estimated_calories_kcal` integer DEFAULT 0 NOT NULL,
	`notes` text,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `local_cardio_sessions_user_status_idx` ON `cardio_sessions` (`user_id`,`status`);--> statement-breakpoint
CREATE INDEX `local_cardio_sessions_user_started_idx` ON `cardio_sessions` (`user_id`,`started_at`);--> statement-breakpoint
CREATE TABLE `daily_step_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`date` text NOT NULL,
	`steps` integer NOT NULL,
	`source` text DEFAULT 'MANUAL' NOT NULL,
	`distance_km` real DEFAULT 0 NOT NULL,
	`estimated_calories_kcal` integer DEFAULT 0 NOT NULL,
	`sync_status` text DEFAULT 'PENDING' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `local_daily_step_logs_user_date_uidx` ON `daily_step_logs` (`user_id`,`date`);