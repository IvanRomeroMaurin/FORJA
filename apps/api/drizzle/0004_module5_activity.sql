CREATE TABLE "cardio_intervals" (
	"id" uuid PRIMARY KEY NOT NULL,
	"cardio_session_id" uuid NOT NULL,
	"order_index" smallint NOT NULL,
	"kind" varchar(8) NOT NULL,
	"duration_seconds" integer NOT NULL,
	"distance_meters" integer,
	CONSTRAINT "chk_cardio_intervals_order_non_negative" CHECK ("cardio_intervals"."order_index" >= 0),
	CONSTRAINT "chk_cardio_intervals_kind" CHECK ("cardio_intervals"."kind" IN ('EFFORT', 'REST')),
	CONSTRAINT "chk_cardio_intervals_duration_positive" CHECK ("cardio_intervals"."duration_seconds" >= 1),
	CONSTRAINT "chk_cardio_intervals_distance_non_negative" CHECK ("cardio_intervals"."distance_meters" IS NULL OR "cardio_intervals"."distance_meters" >= 0)
);
--> statement-breakpoint
CREATE TABLE "cardio_sessions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"discipline" varchar(16) NOT NULL,
	"mode" varchar(8) NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"duration_seconds" integer NOT NULL,
	"distance_km" numeric(6, 2),
	"rpe" smallint,
	"body_weight_kg_snapshot" numeric(5, 2),
	"estimated_calories_kcal" integer DEFAULT 0 NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_cardio_sessions_discipline" CHECK ("cardio_sessions"."discipline" IN ('CAMINATA', 'TROTE', 'SPRINT', 'CICLISMO', 'NATACION')),
	CONSTRAINT "chk_cardio_sessions_mode" CHECK ("cardio_sessions"."mode" IN ('LIVE', 'MANUAL')),
	CONSTRAINT "chk_cardio_sessions_duration_range" CHECK ("cardio_sessions"."duration_seconds" BETWEEN 1 AND 86400),
	CONSTRAINT "chk_cardio_sessions_distance_range" CHECK ("cardio_sessions"."distance_km" IS NULL OR ("cardio_sessions"."distance_km" BETWEEN 0 AND 500)),
	CONSTRAINT "chk_cardio_sessions_rpe_range" CHECK ("cardio_sessions"."rpe" IS NULL OR ("cardio_sessions"."rpe" BETWEEN 1 AND 10)),
	CONSTRAINT "chk_cardio_sessions_calories_non_negative" CHECK ("cardio_sessions"."estimated_calories_kcal" >= 0)
);
--> statement-breakpoint
CREATE TABLE "daily_step_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"steps" integer NOT NULL,
	"source" varchar(16) NOT NULL,
	"distance_km" numeric(7, 2) DEFAULT '0' NOT NULL,
	"estimated_calories_kcal" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_daily_step_logs_steps_range" CHECK ("daily_step_logs"."steps" BETWEEN 0 AND 200000),
	CONSTRAINT "chk_daily_step_logs_source" CHECK ("daily_step_logs"."source" IN ('MANUAL', 'HEALTH_CONNECT')),
	CONSTRAINT "chk_daily_step_logs_calories_non_negative" CHECK ("daily_step_logs"."estimated_calories_kcal" >= 0)
);
--> statement-breakpoint
ALTER TABLE "cardio_intervals" ADD CONSTRAINT "cardio_intervals_cardio_session_id_cardio_sessions_id_fk" FOREIGN KEY ("cardio_session_id") REFERENCES "public"."cardio_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cardio_sessions" ADD CONSTRAINT "cardio_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_step_logs" ADD CONSTRAINT "daily_step_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cardio_intervals_session_order_uidx" ON "cardio_intervals" USING btree ("cardio_session_id","order_index");--> statement-breakpoint
CREATE INDEX "cardio_sessions_user_started_idx" ON "cardio_sessions" USING btree ("user_id","started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "daily_step_logs_user_date_uidx" ON "daily_step_logs" USING btree ("user_id","date");