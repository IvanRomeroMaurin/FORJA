CREATE TABLE "exercise_secondary_muscles" (
	"exercise_id" uuid NOT NULL,
	"muscle_group" varchar(32) NOT NULL,
	CONSTRAINT "exercise_secondary_muscles_pkey" PRIMARY KEY("exercise_id","muscle_group"),
	CONSTRAINT "chk_exercise_secondary_muscles_group" CHECK ("exercise_secondary_muscles"."muscle_group" IN ('PECHO', 'ESPALDA', 'HOMBROS', 'BICEPS', 'TRICEPS', 'ANTEBRAZOS', 'ABDOMEN', 'CUADRICEPS', 'ISQUIOTIBIALES', 'GLUTEOS', 'GEMELOS', 'CUERPO_COMPLETO'))
);
--> statement-breakpoint
CREATE TABLE "exercises" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid,
	"slug" varchar(120),
	"name" varchar(120) NOT NULL,
	"primary_muscle_group" varchar(32) NOT NULL,
	"exercise_type" varchar(24) NOT NULL,
	"equipment" varchar(24) NOT NULL,
	"description" text,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exercises_slug_unique" UNIQUE("slug"),
	CONSTRAINT "chk_exercises_name_length" CHECK (char_length(btrim("exercises"."name")) >= 2),
	CONSTRAINT "chk_exercises_global_slug_invariant" CHECK (("exercises"."user_id" IS NULL AND "exercises"."slug" IS NOT NULL) OR ("exercises"."user_id" IS NOT NULL AND "exercises"."slug" IS NULL)),
	CONSTRAINT "chk_exercises_primary_muscle_group" CHECK ("exercises"."primary_muscle_group" IN ('PECHO', 'ESPALDA', 'HOMBROS', 'BICEPS', 'TRICEPS', 'ANTEBRAZOS', 'ABDOMEN', 'CUADRICEPS', 'ISQUIOTIBIALES', 'GLUTEOS', 'GEMELOS', 'CUERPO_COMPLETO')),
	CONSTRAINT "chk_exercises_type" CHECK ("exercises"."exercise_type" IN ('COMPUESTO', 'AISLAMIENTO')),
	CONSTRAINT "chk_exercises_equipment" CHECK ("exercises"."equipment" IN ('BARRA', 'MANCUERNAS', 'MAQUINA', 'POLEA', 'PESO_CORPORAL', 'KETTLEBELL', 'BANDA', 'OTRO'))
);
--> statement-breakpoint
ALTER TABLE "exercise_secondary_muscles" ADD CONSTRAINT "exercise_secondary_muscles_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exercise_secondary_muscles_group_idx" ON "exercise_secondary_muscles" USING btree ("muscle_group");--> statement-breakpoint
CREATE INDEX "exercises_user_id_idx" ON "exercises" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "exercises_primary_muscle_idx" ON "exercises" USING btree ("primary_muscle_group");--> statement-breakpoint
CREATE INDEX "exercises_type_equipment_idx" ON "exercises" USING btree ("exercise_type","equipment");