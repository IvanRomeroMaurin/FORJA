ALTER TABLE `cardio_sessions` ADD `gps_enabled` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `cardio_sessions` ADD `gps_distance_meters` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `cardio_sessions` ADD `gps_last_lat` real;--> statement-breakpoint
ALTER TABLE `cardio_sessions` ADD `gps_last_lon` real;--> statement-breakpoint
ALTER TABLE `cardio_sessions` ADD `gps_last_timestamp_ms` integer;--> statement-breakpoint
ALTER TABLE `cardio_sessions` ADD `gps_last_accuracy_meters` real;