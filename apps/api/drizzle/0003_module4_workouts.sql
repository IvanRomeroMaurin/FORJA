CREATE TABLE "personal_records" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"record_type" varchar(24) NOT NULL,
	"value" numeric(7, 2) NOT NULL,
	"workout_set_id" uuid NOT NULL,
	"workout_session_id" uuid NOT NULL,
	"achieved_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_personal_records_type" CHECK ("personal_records"."record_type" IN ('MAX_WEIGHT', 'MAX_ESTIMATED_1RM')),
	CONSTRAINT "chk_personal_records_value_positive" CHECK ("personal_records"."value" > 0)
);
--> statement-breakpoint
CREATE TABLE "workout_session_exercises" (
	"id" uuid PRIMARY KEY NOT NULL,
	"workout_session_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"order_index" smallint NOT NULL,
	"rest_seconds" smallint DEFAULT 90 NOT NULL,
	"notes" text,
	CONSTRAINT "chk_workout_session_exercises_order_non_negative" CHECK ("workout_session_exercises"."order_index" >= 0),
	CONSTRAINT "chk_workout_session_exercises_rest_seconds" CHECK ("workout_session_exercises"."rest_seconds" BETWEEN 15 AND 600)
);
--> statement-breakpoint
CREATE TABLE "workout_sessions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"routine_id" uuid,
	"routine_day_id" uuid,
	"title" varchar(120) NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone NOT NULL,
	"duration_minutes" integer NOT NULL,
	"rpe" smallint,
	"body_weight_kg_snapshot" numeric(5, 2),
	"total_effective_volume_kg" numeric(10, 2) DEFAULT '0' NOT NULL,
	"estimated_calories_kcal" integer DEFAULT 0 NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_workout_sessions_title_non_empty" CHECK (char_length(btrim("workout_sessions"."title")) >= 1),
	CONSTRAINT "chk_workout_sessions_time_range" CHECK ("workout_sessions"."finished_at" >= "workout_sessions"."started_at"),
	CONSTRAINT "chk_workout_sessions_duration_non_negative" CHECK ("workout_sessions"."duration_minutes" >= 0),
	CONSTRAINT "chk_workout_sessions_rpe_range" CHECK ("workout_sessions"."rpe" IS NULL OR ("workout_sessions"."rpe" BETWEEN 1 AND 10)),
	CONSTRAINT "chk_workout_sessions_volume_non_negative" CHECK ("workout_sessions"."total_effective_volume_kg" >= 0),
	CONSTRAINT "chk_workout_sessions_calories_non_negative" CHECK ("workout_sessions"."estimated_calories_kcal" >= 0)
);
--> statement-breakpoint
CREATE TABLE "workout_sets" (
	"id" uuid PRIMARY KEY NOT NULL,
	"workout_session_exercise_id" uuid NOT NULL,
	"set_number" smallint NOT NULL,
	"set_type" varchar(20) NOT NULL,
	"weight_kg" numeric(6, 2) NOT NULL,
	"reps" smallint NOT NULL,
	"completed" boolean DEFAULT true NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "chk_workout_sets_set_number_positive" CHECK ("workout_sets"."set_number" >= 1),
	CONSTRAINT "chk_workout_sets_type" CHECK ("workout_sets"."set_type" IN ('CALENTAMIENTO', 'EFECTIVA', 'DROPSET', 'FALLO')),
	CONSTRAINT "chk_workout_sets_weight_range" CHECK ("workout_sets"."weight_kg" BETWEEN 0 AND 1000),
	CONSTRAINT "chk_workout_sets_reps_range" CHECK ("workout_sets"."reps" BETWEEN 1 AND 200)
);
--> statement-breakpoint
ALTER TABLE "personal_records" ADD CONSTRAINT "personal_records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_records" ADD CONSTRAINT "personal_records_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_records" ADD CONSTRAINT "personal_records_workout_set_id_workout_sets_id_fk" FOREIGN KEY ("workout_set_id") REFERENCES "public"."workout_sets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personal_records" ADD CONSTRAINT "personal_records_workout_session_id_workout_sessions_id_fk" FOREIGN KEY ("workout_session_id") REFERENCES "public"."workout_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_session_exercises" ADD CONSTRAINT "workout_session_exercises_workout_session_id_workout_sessions_id_fk" FOREIGN KEY ("workout_session_id") REFERENCES "public"."workout_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_session_exercises" ADD CONSTRAINT "workout_session_exercises_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_routine_id_routines_id_fk" FOREIGN KEY ("routine_id") REFERENCES "public"."routines"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_routine_day_id_routine_days_id_fk" FOREIGN KEY ("routine_day_id") REFERENCES "public"."routine_days"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workout_sets" ADD CONSTRAINT "workout_sets_workout_session_exercise_id_workout_session_exercises_id_fk" FOREIGN KEY ("workout_session_exercise_id") REFERENCES "public"."workout_session_exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "personal_records_user_exercise_type_uidx" ON "personal_records" USING btree ("user_id","exercise_id","record_type");--> statement-breakpoint
CREATE INDEX "personal_records_user_id_idx" ON "personal_records" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "workout_session_exercises_session_order_uidx" ON "workout_session_exercises" USING btree ("workout_session_id","order_index");--> statement-breakpoint
CREATE INDEX "workout_session_exercises_exercise_id_idx" ON "workout_session_exercises" USING btree ("exercise_id");--> statement-breakpoint
CREATE INDEX "workout_sessions_user_finished_idx" ON "workout_sessions" USING btree ("user_id","finished_at");--> statement-breakpoint
CREATE UNIQUE INDEX "workout_sets_exercise_set_number_uidx" ON "workout_sets" USING btree ("workout_session_exercise_id","set_number");