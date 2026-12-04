CREATE TABLE "routine_day_exercises" (
	"id" uuid PRIMARY KEY NOT NULL,
	"routine_day_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"order_index" smallint NOT NULL,
	"target_sets" smallint NOT NULL,
	"target_reps_min" smallint NOT NULL,
	"target_reps_max" smallint NOT NULL,
	"rest_seconds" smallint DEFAULT 90 NOT NULL,
	"notes" text,
	CONSTRAINT "chk_routine_day_exercises_order_non_negative" CHECK ("routine_day_exercises"."order_index" >= 0),
	CONSTRAINT "chk_routine_day_exercises_target_sets" CHECK ("routine_day_exercises"."target_sets" BETWEEN 1 AND 20),
	CONSTRAINT "chk_routine_day_exercises_reps_min" CHECK ("routine_day_exercises"."target_reps_min" BETWEEN 1 AND 200),
	CONSTRAINT "chk_routine_day_exercises_reps_max" CHECK ("routine_day_exercises"."target_reps_max" BETWEEN 1 AND 200 AND "routine_day_exercises"."target_reps_max" >= "routine_day_exercises"."target_reps_min"),
	CONSTRAINT "chk_routine_day_exercises_rest_seconds" CHECK ("routine_day_exercises"."rest_seconds" BETWEEN 15 AND 600)
);
--> statement-breakpoint
CREATE TABLE "routine_days" (
	"id" uuid PRIMARY KEY NOT NULL,
	"routine_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"order_index" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_routine_days_name_length" CHECK (char_length(btrim("routine_days"."name")) >= 2),
	CONSTRAINT "chk_routine_days_order_non_negative" CHECK ("routine_days"."order_index" >= 0)
);
--> statement-breakpoint
CREATE TABLE "routines" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid,
	"slug" varchar(120),
	"name" varchar(120) NOT NULL,
	"description" text,
	"is_template" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "routines_slug_unique" UNIQUE("slug"),
	CONSTRAINT "chk_routines_name_length" CHECK (char_length(btrim("routines"."name")) >= 2),
	CONSTRAINT "chk_routines_template_ownership" CHECK (("routines"."is_template" = true AND "routines"."user_id" IS NULL AND "routines"."slug" IS NOT NULL AND "routines"."is_active" = false) OR ("routines"."is_template" = false AND "routines"."user_id" IS NOT NULL AND "routines"."slug" IS NULL)),
	CONSTRAINT "chk_routines_archived_not_active" CHECK ("routines"."archived_at" IS NULL OR "routines"."is_active" = false)
);
--> statement-breakpoint
ALTER TABLE "routine_day_exercises" ADD CONSTRAINT "routine_day_exercises_routine_day_id_routine_days_id_fk" FOREIGN KEY ("routine_day_id") REFERENCES "public"."routine_days"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routine_day_exercises" ADD CONSTRAINT "routine_day_exercises_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routine_days" ADD CONSTRAINT "routine_days_routine_id_routines_id_fk" FOREIGN KEY ("routine_id") REFERENCES "public"."routines"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routines" ADD CONSTRAINT "routines_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "routine_day_exercises_day_order_uidx" ON "routine_day_exercises" USING btree ("routine_day_id","order_index");--> statement-breakpoint
CREATE INDEX "routine_day_exercises_exercise_id_idx" ON "routine_day_exercises" USING btree ("exercise_id");--> statement-breakpoint
CREATE UNIQUE INDEX "routine_days_routine_order_uidx" ON "routine_days" USING btree ("routine_id","order_index");--> statement-breakpoint
CREATE INDEX "routines_user_id_idx" ON "routines" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "routines_one_active_per_user_uidx" ON "routines" USING btree ("user_id") WHERE "routines"."is_active" = true AND "routines"."archived_at" IS NULL;