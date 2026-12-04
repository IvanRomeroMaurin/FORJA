CREATE TABLE "refresh_tokens" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"family_id" uuid NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"replaced_by_token_id" uuid,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refresh_tokens_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "chk_refresh_tokens_hash_length" CHECK (char_length("refresh_tokens"."token_hash") = 64),
	CONSTRAINT "chk_refresh_tokens_expires_after_created" CHECK ("refresh_tokens"."expires_at" > "refresh_tokens"."created_at"),
	CONSTRAINT "chk_refresh_tokens_not_self_replaced" CHECK ("refresh_tokens"."replaced_by_token_id" IS NULL OR "refresh_tokens"."replaced_by_token_id" <> "refresh_tokens"."id"),
	CONSTRAINT "chk_refresh_tokens_replaced_requires_revoked" CHECK ("refresh_tokens"."replaced_by_token_id" IS NULL OR "refresh_tokens"."revoked_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "chk_users_email_normalized" CHECK ("users"."email" = lower(btrim("users"."email")) AND char_length("users"."email") > 0),
	CONSTRAINT "chk_users_password_hash_not_empty" CHECK (char_length("users"."password_hash") > 0)
);
--> statement-breakpoint
CREATE TABLE "body_weight_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"weight_kg" numeric(5, 2) NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_body_weight_logs_weight_kg" CHECK ("body_weight_logs"."weight_kg" >= 25 AND "body_weight_logs"."weight_kg" <= 300)
);
--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"weight_unit" varchar(4) DEFAULT 'kg' NOT NULL,
	"distance_unit" varchar(4) DEFAULT 'km' NOT NULL,
	"daily_step_goal" integer DEFAULT 8000 NOT NULL,
	"weekly_workout_days_goal" smallint DEFAULT 4 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_user_preferences_weight_unit" CHECK ("user_preferences"."weight_unit" IN ('kg', 'lb')),
	CONSTRAINT "chk_user_preferences_distance_unit" CHECK ("user_preferences"."distance_unit" IN ('km', 'mi')),
	CONSTRAINT "chk_user_preferences_daily_step_goal" CHECK ("user_preferences"."daily_step_goal" BETWEEN 1000 AND 50000),
	CONSTRAINT "chk_user_preferences_weekly_workout_days_goal" CHECK ("user_preferences"."weekly_workout_days_goal" BETWEEN 1 AND 7)
);
--> statement-breakpoint
CREATE TABLE "user_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"birth_date" date NOT NULL,
	"biological_sex" varchar(16) NOT NULL,
	"height_cm" smallint NOT NULL,
	"activity_level" varchar(16) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_user_profiles_birth_date_min" CHECK ("user_profiles"."birth_date" >= DATE '1900-01-01'),
	CONSTRAINT "chk_user_profiles_biological_sex" CHECK ("user_profiles"."biological_sex" IN ('MASCULINO', 'FEMENINO')),
	CONSTRAINT "chk_user_profiles_height_cm" CHECK ("user_profiles"."height_cm" BETWEEN 100 AND 250),
	CONSTRAINT "chk_user_profiles_activity_level" CHECK ("user_profiles"."activity_level" IN ('SEDENTARIO', 'MODERADO', 'ACTIVO'))
);
--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_replaced_by_token_id_refresh_tokens_id_fk" FOREIGN KEY ("replaced_by_token_id") REFERENCES "public"."refresh_tokens"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "body_weight_logs" ADD CONSTRAINT "body_weight_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "refresh_tokens_family_id_idx" ON "refresh_tokens" USING btree ("family_id");--> statement-breakpoint
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "body_weight_logs_user_recorded_idx" ON "body_weight_logs" USING btree ("user_id","recorded_at" DESC NULLS LAST,"created_at" DESC NULLS LAST);