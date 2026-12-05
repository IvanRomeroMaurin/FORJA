--
-- PostgreSQL database dump
--


-- Dumped from database version 16.16
-- Dumped by pg_dump version 16.16

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: body_weight_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.body_weight_logs (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    weight_kg numeric(5,2) NOT NULL,
    recorded_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_body_weight_logs_weight_kg CHECK (((weight_kg >= (25)::numeric) AND (weight_kg <= (300)::numeric)))
);


--
-- Name: cardio_intervals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cardio_intervals (
    id uuid NOT NULL,
    cardio_session_id uuid NOT NULL,
    order_index smallint NOT NULL,
    kind character varying(8) NOT NULL,
    duration_seconds integer NOT NULL,
    distance_meters integer,
    CONSTRAINT chk_cardio_intervals_distance_non_negative CHECK (((distance_meters IS NULL) OR (distance_meters >= 0))),
    CONSTRAINT chk_cardio_intervals_duration_positive CHECK ((duration_seconds >= 1)),
    CONSTRAINT chk_cardio_intervals_kind CHECK (((kind)::text = ANY ((ARRAY['EFFORT'::character varying, 'REST'::character varying])::text[]))),
    CONSTRAINT chk_cardio_intervals_order_non_negative CHECK ((order_index >= 0))
);


--
-- Name: cardio_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cardio_sessions (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    discipline character varying(16) NOT NULL,
    mode character varying(8) NOT NULL,
    started_at timestamp with time zone NOT NULL,
    duration_seconds integer NOT NULL,
    distance_km numeric(6,2),
    rpe smallint,
    body_weight_kg_snapshot numeric(5,2),
    estimated_calories_kcal integer DEFAULT 0 NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    route_points jsonb,
    CONSTRAINT chk_cardio_sessions_calories_non_negative CHECK ((estimated_calories_kcal >= 0)),
    CONSTRAINT chk_cardio_sessions_discipline CHECK (((discipline)::text = ANY ((ARRAY['CAMINATA'::character varying, 'TROTE'::character varying, 'SPRINT'::character varying, 'CICLISMO'::character varying, 'NATACION'::character varying])::text[]))),
    CONSTRAINT chk_cardio_sessions_distance_range CHECK (((distance_km IS NULL) OR ((distance_km >= (0)::numeric) AND (distance_km <= (500)::numeric)))),
    CONSTRAINT chk_cardio_sessions_duration_range CHECK (((duration_seconds >= 1) AND (duration_seconds <= 86400))),
    CONSTRAINT chk_cardio_sessions_mode CHECK (((mode)::text = ANY ((ARRAY['LIVE'::character varying, 'MANUAL'::character varying])::text[]))),
    CONSTRAINT chk_cardio_sessions_rpe_range CHECK (((rpe IS NULL) OR ((rpe >= 1) AND (rpe <= 10))))
);


--
-- Name: daily_step_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.daily_step_logs (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    date date NOT NULL,
    steps integer NOT NULL,
    source character varying(16) NOT NULL,
    distance_km numeric(7,2) DEFAULT '0'::numeric NOT NULL,
    estimated_calories_kcal integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_daily_step_logs_calories_non_negative CHECK ((estimated_calories_kcal >= 0)),
    CONSTRAINT chk_daily_step_logs_source CHECK (((source)::text = ANY ((ARRAY['MANUAL'::character varying, 'HEALTH_CONNECT'::character varying, 'DEVICE_SENSOR'::character varying])::text[]))),
    CONSTRAINT chk_daily_step_logs_steps_range CHECK (((steps >= 0) AND (steps <= 200000)))
);


--
-- Name: exercise_secondary_muscles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.exercise_secondary_muscles (
    exercise_id uuid NOT NULL,
    muscle_group character varying(32) NOT NULL,
    CONSTRAINT chk_exercise_secondary_muscles_group CHECK (((muscle_group)::text = ANY ((ARRAY['PECHO'::character varying, 'ESPALDA'::character varying, 'HOMBROS'::character varying, 'BICEPS'::character varying, 'TRICEPS'::character varying, 'ANTEBRAZOS'::character varying, 'ABDOMEN'::character varying, 'CUADRICEPS'::character varying, 'ISQUIOTIBIALES'::character varying, 'GLUTEOS'::character varying, 'GEMELOS'::character varying, 'CUERPO_COMPLETO'::character varying])::text[])))
);


--
-- Name: exercises; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.exercises (
    id uuid NOT NULL,
    user_id uuid,
    slug character varying(120),
    name character varying(120) NOT NULL,
    primary_muscle_group character varying(32) NOT NULL,
    exercise_type character varying(24) NOT NULL,
    equipment character varying(24) NOT NULL,
    description text,
    archived_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_exercises_equipment CHECK (((equipment)::text = ANY ((ARRAY['BARRA'::character varying, 'MANCUERNAS'::character varying, 'MAQUINA'::character varying, 'POLEA'::character varying, 'PESO_CORPORAL'::character varying, 'KETTLEBELL'::character varying, 'BANDA'::character varying, 'OTRO'::character varying])::text[]))),
    CONSTRAINT chk_exercises_global_slug_invariant CHECK ((((user_id IS NULL) AND (slug IS NOT NULL)) OR ((user_id IS NOT NULL) AND (slug IS NULL)))),
    CONSTRAINT chk_exercises_name_length CHECK ((char_length(btrim((name)::text)) >= 2)),
    CONSTRAINT chk_exercises_primary_muscle_group CHECK (((primary_muscle_group)::text = ANY ((ARRAY['PECHO'::character varying, 'ESPALDA'::character varying, 'HOMBROS'::character varying, 'BICEPS'::character varying, 'TRICEPS'::character varying, 'ANTEBRAZOS'::character varying, 'ABDOMEN'::character varying, 'CUADRICEPS'::character varying, 'ISQUIOTIBIALES'::character varying, 'GLUTEOS'::character varying, 'GEMELOS'::character varying, 'CUERPO_COMPLETO'::character varying])::text[]))),
    CONSTRAINT chk_exercises_type CHECK (((exercise_type)::text = ANY ((ARRAY['COMPUESTO'::character varying, 'AISLAMIENTO'::character varying])::text[])))
);


--
-- Name: personal_records; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.personal_records (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    exercise_id uuid NOT NULL,
    record_type character varying(24) NOT NULL,
    value numeric(7,2) NOT NULL,
    workout_set_id uuid NOT NULL,
    workout_session_id uuid NOT NULL,
    achieved_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_personal_records_type CHECK (((record_type)::text = ANY ((ARRAY['MAX_WEIGHT'::character varying, 'MAX_ESTIMATED_1RM'::character varying])::text[]))),
    CONSTRAINT chk_personal_records_value_positive CHECK ((value > (0)::numeric))
);


--
-- Name: refresh_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.refresh_tokens (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    family_id uuid NOT NULL,
    token_hash character varying(64) NOT NULL,
    replaced_by_token_id uuid,
    expires_at timestamp with time zone NOT NULL,
    revoked_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_refresh_tokens_expires_after_created CHECK ((expires_at > created_at)),
    CONSTRAINT chk_refresh_tokens_hash_length CHECK ((char_length((token_hash)::text) = 64)),
    CONSTRAINT chk_refresh_tokens_not_self_replaced CHECK (((replaced_by_token_id IS NULL) OR (replaced_by_token_id <> id))),
    CONSTRAINT chk_refresh_tokens_replaced_requires_revoked CHECK (((replaced_by_token_id IS NULL) OR (revoked_at IS NOT NULL)))
);


--
-- Name: routine_day_exercises; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.routine_day_exercises (
    id uuid NOT NULL,
    routine_day_id uuid NOT NULL,
    exercise_id uuid NOT NULL,
    order_index smallint NOT NULL,
    target_sets smallint NOT NULL,
    target_reps_min smallint NOT NULL,
    target_reps_max smallint NOT NULL,
    rest_seconds smallint DEFAULT 90 NOT NULL,
    notes text,
    CONSTRAINT chk_routine_day_exercises_order_non_negative CHECK ((order_index >= 0)),
    CONSTRAINT chk_routine_day_exercises_reps_max CHECK ((((target_reps_max >= 1) AND (target_reps_max <= 200)) AND (target_reps_max >= target_reps_min))),
    CONSTRAINT chk_routine_day_exercises_reps_min CHECK (((target_reps_min >= 1) AND (target_reps_min <= 200))),
    CONSTRAINT chk_routine_day_exercises_rest_seconds CHECK (((rest_seconds >= 15) AND (rest_seconds <= 600))),
    CONSTRAINT chk_routine_day_exercises_target_sets CHECK (((target_sets >= 1) AND (target_sets <= 20)))
);


--
-- Name: routine_days; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.routine_days (
    id uuid NOT NULL,
    routine_id uuid NOT NULL,
    name character varying(100) NOT NULL,
    order_index smallint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    scheduled_weekday smallint,
    CONSTRAINT chk_routine_days_name_length CHECK ((char_length(btrim((name)::text)) >= 2)),
    CONSTRAINT chk_routine_days_order_non_negative CHECK ((order_index >= 0)),
    CONSTRAINT chk_routine_days_scheduled_weekday CHECK (((scheduled_weekday IS NULL) OR ((scheduled_weekday >= 1) AND (scheduled_weekday <= 7))))
);


--
-- Name: routines; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.routines (
    id uuid NOT NULL,
    user_id uuid,
    slug character varying(120),
    name character varying(120) NOT NULL,
    description text,
    is_template boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT false NOT NULL,
    archived_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_routines_archived_not_active CHECK (((archived_at IS NULL) OR (is_active = false))),
    CONSTRAINT chk_routines_name_length CHECK ((char_length(btrim((name)::text)) >= 2)),
    CONSTRAINT chk_routines_template_ownership CHECK ((((is_template = true) AND (user_id IS NULL) AND (slug IS NOT NULL) AND (is_active = false)) OR ((is_template = false) AND (user_id IS NOT NULL) AND (slug IS NULL))))
);


--
-- Name: user_preferences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_preferences (
    user_id uuid NOT NULL,
    weight_unit character varying(4) DEFAULT 'kg'::character varying NOT NULL,
    distance_unit character varying(4) DEFAULT 'km'::character varying NOT NULL,
    daily_step_goal integer DEFAULT 8000 NOT NULL,
    weekly_workout_days_goal smallint DEFAULT 4 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_user_preferences_daily_step_goal CHECK (((daily_step_goal >= 1000) AND (daily_step_goal <= 50000))),
    CONSTRAINT chk_user_preferences_distance_unit CHECK (((distance_unit)::text = ANY ((ARRAY['km'::character varying, 'mi'::character varying])::text[]))),
    CONSTRAINT chk_user_preferences_weekly_workout_days_goal CHECK (((weekly_workout_days_goal >= 1) AND (weekly_workout_days_goal <= 7))),
    CONSTRAINT chk_user_preferences_weight_unit CHECK (((weight_unit)::text = ANY ((ARRAY['kg'::character varying, 'lb'::character varying])::text[])))
);


--
-- Name: user_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_profiles (
    user_id uuid NOT NULL,
    birth_date date NOT NULL,
    biological_sex character varying(16) NOT NULL,
    height_cm smallint NOT NULL,
    activity_level character varying(16) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_user_profiles_activity_level CHECK (((activity_level)::text = ANY ((ARRAY['SEDENTARIO'::character varying, 'MODERADO'::character varying, 'ACTIVO'::character varying])::text[]))),
    CONSTRAINT chk_user_profiles_biological_sex CHECK (((biological_sex)::text = ANY ((ARRAY['MASCULINO'::character varying, 'FEMENINO'::character varying])::text[]))),
    CONSTRAINT chk_user_profiles_birth_date_min CHECK ((birth_date >= '1900-01-01'::date)),
    CONSTRAINT chk_user_profiles_height_cm CHECK (((height_cm >= 100) AND (height_cm <= 250)))
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid NOT NULL,
    email character varying(255) NOT NULL,
    password_hash text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_users_email_normalized CHECK ((((email)::text = lower(btrim((email)::text))) AND (char_length((email)::text) > 0))),
    CONSTRAINT chk_users_password_hash_not_empty CHECK ((char_length(password_hash) > 0))
);


--
-- Name: workout_session_exercises; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.workout_session_exercises (
    id uuid NOT NULL,
    workout_session_id uuid NOT NULL,
    exercise_id uuid NOT NULL,
    order_index smallint NOT NULL,
    rest_seconds smallint DEFAULT 90 NOT NULL,
    notes text,
    CONSTRAINT chk_workout_session_exercises_order_non_negative CHECK ((order_index >= 0)),
    CONSTRAINT chk_workout_session_exercises_rest_seconds CHECK (((rest_seconds >= 15) AND (rest_seconds <= 600)))
);


--
-- Name: workout_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.workout_sessions (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    routine_id uuid,
    routine_day_id uuid,
    title character varying(120) NOT NULL,
    started_at timestamp with time zone NOT NULL,
    finished_at timestamp with time zone NOT NULL,
    duration_minutes integer NOT NULL,
    rpe smallint,
    body_weight_kg_snapshot numeric(5,2),
    total_effective_volume_kg numeric(10,2) DEFAULT '0'::numeric NOT NULL,
    estimated_calories_kcal integer DEFAULT 0 NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_workout_sessions_calories_non_negative CHECK ((estimated_calories_kcal >= 0)),
    CONSTRAINT chk_workout_sessions_duration_non_negative CHECK ((duration_minutes >= 0)),
    CONSTRAINT chk_workout_sessions_rpe_range CHECK (((rpe IS NULL) OR ((rpe >= 1) AND (rpe <= 10)))),
    CONSTRAINT chk_workout_sessions_time_range CHECK ((finished_at >= started_at)),
    CONSTRAINT chk_workout_sessions_title_non_empty CHECK ((char_length(btrim((title)::text)) >= 1)),
    CONSTRAINT chk_workout_sessions_volume_non_negative CHECK ((total_effective_volume_kg >= (0)::numeric))
);


--
-- Name: workout_sets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.workout_sets (
    id uuid NOT NULL,
    workout_session_exercise_id uuid NOT NULL,
    set_number smallint NOT NULL,
    set_type character varying(20) NOT NULL,
    weight_kg numeric(6,2) NOT NULL,
    reps smallint NOT NULL,
    completed boolean DEFAULT true NOT NULL,
    completed_at timestamp with time zone,
    CONSTRAINT chk_workout_sets_reps_range CHECK (((reps >= 1) AND (reps <= 200))),
    CONSTRAINT chk_workout_sets_set_number_positive CHECK ((set_number >= 1)),
    CONSTRAINT chk_workout_sets_type CHECK (((set_type)::text = ANY ((ARRAY['CALENTAMIENTO'::character varying, 'EFECTIVA'::character varying, 'DROPSET'::character varying, 'FALLO'::character varying])::text[]))),
    CONSTRAINT chk_workout_sets_weight_range CHECK (((weight_kg >= (0)::numeric) AND (weight_kg <= (1000)::numeric)))
);


--
-- Name: body_weight_logs body_weight_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.body_weight_logs
    ADD CONSTRAINT body_weight_logs_pkey PRIMARY KEY (id);


--
-- Name: cardio_intervals cardio_intervals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cardio_intervals
    ADD CONSTRAINT cardio_intervals_pkey PRIMARY KEY (id);


--
-- Name: cardio_sessions cardio_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cardio_sessions
    ADD CONSTRAINT cardio_sessions_pkey PRIMARY KEY (id);


--
-- Name: daily_step_logs daily_step_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_step_logs
    ADD CONSTRAINT daily_step_logs_pkey PRIMARY KEY (id);


--
-- Name: exercise_secondary_muscles exercise_secondary_muscles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exercise_secondary_muscles
    ADD CONSTRAINT exercise_secondary_muscles_pkey PRIMARY KEY (exercise_id, muscle_group);


--
-- Name: exercises exercises_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exercises
    ADD CONSTRAINT exercises_pkey PRIMARY KEY (id);


--
-- Name: exercises exercises_slug_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exercises
    ADD CONSTRAINT exercises_slug_unique UNIQUE (slug);


--
-- Name: personal_records personal_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal_records
    ADD CONSTRAINT personal_records_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_token_hash_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_token_hash_unique UNIQUE (token_hash);


--
-- Name: routine_day_exercises routine_day_exercises_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.routine_day_exercises
    ADD CONSTRAINT routine_day_exercises_pkey PRIMARY KEY (id);


--
-- Name: routine_days routine_days_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.routine_days
    ADD CONSTRAINT routine_days_pkey PRIMARY KEY (id);


--
-- Name: routines routines_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.routines
    ADD CONSTRAINT routines_pkey PRIMARY KEY (id);


--
-- Name: routines routines_slug_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.routines
    ADD CONSTRAINT routines_slug_unique UNIQUE (slug);


--
-- Name: user_preferences user_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_preferences
    ADD CONSTRAINT user_preferences_pkey PRIMARY KEY (user_id);


--
-- Name: user_profiles user_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_profiles
    ADD CONSTRAINT user_profiles_pkey PRIMARY KEY (user_id);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: workout_session_exercises workout_session_exercises_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.workout_session_exercises
    ADD CONSTRAINT workout_session_exercises_pkey PRIMARY KEY (id);


--
-- Name: workout_sessions workout_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.workout_sessions
    ADD CONSTRAINT workout_sessions_pkey PRIMARY KEY (id);


--
-- Name: workout_sets workout_sets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.workout_sets
    ADD CONSTRAINT workout_sets_pkey PRIMARY KEY (id);


--
-- Name: body_weight_logs_user_recorded_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX body_weight_logs_user_recorded_idx ON public.body_weight_logs USING btree (user_id, recorded_at DESC NULLS LAST, created_at DESC NULLS LAST);


--
-- Name: cardio_intervals_session_order_uidx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX cardio_intervals_session_order_uidx ON public.cardio_intervals USING btree (cardio_session_id, order_index);


--
-- Name: cardio_sessions_user_started_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX cardio_sessions_user_started_idx ON public.cardio_sessions USING btree (user_id, started_at);


--
-- Name: daily_step_logs_user_date_uidx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX daily_step_logs_user_date_uidx ON public.daily_step_logs USING btree (user_id, date);


--
-- Name: exercise_secondary_muscles_group_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX exercise_secondary_muscles_group_idx ON public.exercise_secondary_muscles USING btree (muscle_group);


--
-- Name: exercises_primary_muscle_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX exercises_primary_muscle_idx ON public.exercises USING btree (primary_muscle_group);


--
-- Name: exercises_type_equipment_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX exercises_type_equipment_idx ON public.exercises USING btree (exercise_type, equipment);


--
-- Name: exercises_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX exercises_user_id_idx ON public.exercises USING btree (user_id);


--
-- Name: personal_records_user_exercise_type_uidx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX personal_records_user_exercise_type_uidx ON public.personal_records USING btree (user_id, exercise_id, record_type);


--
-- Name: personal_records_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX personal_records_user_id_idx ON public.personal_records USING btree (user_id);


--
-- Name: refresh_tokens_expires_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX refresh_tokens_expires_at_idx ON public.refresh_tokens USING btree (expires_at);


--
-- Name: refresh_tokens_family_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX refresh_tokens_family_id_idx ON public.refresh_tokens USING btree (family_id);


--
-- Name: refresh_tokens_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX refresh_tokens_user_id_idx ON public.refresh_tokens USING btree (user_id);


--
-- Name: routine_day_exercises_day_order_uidx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX routine_day_exercises_day_order_uidx ON public.routine_day_exercises USING btree (routine_day_id, order_index);


--
-- Name: routine_day_exercises_exercise_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX routine_day_exercises_exercise_id_idx ON public.routine_day_exercises USING btree (exercise_id);


--
-- Name: routine_days_routine_order_uidx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX routine_days_routine_order_uidx ON public.routine_days USING btree (routine_id, order_index);


--
-- Name: routines_one_active_per_user_uidx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX routines_one_active_per_user_uidx ON public.routines USING btree (user_id) WHERE ((is_active = true) AND (archived_at IS NULL));


--
-- Name: routines_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX routines_user_id_idx ON public.routines USING btree (user_id);


--
-- Name: workout_session_exercises_exercise_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX workout_session_exercises_exercise_id_idx ON public.workout_session_exercises USING btree (exercise_id);


--
-- Name: workout_session_exercises_session_order_uidx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX workout_session_exercises_session_order_uidx ON public.workout_session_exercises USING btree (workout_session_id, order_index);


--
-- Name: workout_sessions_user_finished_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX workout_sessions_user_finished_idx ON public.workout_sessions USING btree (user_id, finished_at);


--
-- Name: workout_sets_exercise_set_number_uidx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX workout_sets_exercise_set_number_uidx ON public.workout_sets USING btree (workout_session_exercise_id, set_number);


--
-- Name: body_weight_logs body_weight_logs_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.body_weight_logs
    ADD CONSTRAINT body_weight_logs_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: cardio_intervals cardio_intervals_cardio_session_id_cardio_sessions_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cardio_intervals
    ADD CONSTRAINT cardio_intervals_cardio_session_id_cardio_sessions_id_fk FOREIGN KEY (cardio_session_id) REFERENCES public.cardio_sessions(id) ON DELETE CASCADE;


--
-- Name: cardio_sessions cardio_sessions_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cardio_sessions
    ADD CONSTRAINT cardio_sessions_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: daily_step_logs daily_step_logs_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_step_logs
    ADD CONSTRAINT daily_step_logs_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: exercise_secondary_muscles exercise_secondary_muscles_exercise_id_exercises_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exercise_secondary_muscles
    ADD CONSTRAINT exercise_secondary_muscles_exercise_id_exercises_id_fk FOREIGN KEY (exercise_id) REFERENCES public.exercises(id) ON DELETE CASCADE;


--
-- Name: exercises exercises_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exercises
    ADD CONSTRAINT exercises_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: personal_records personal_records_exercise_id_exercises_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal_records
    ADD CONSTRAINT personal_records_exercise_id_exercises_id_fk FOREIGN KEY (exercise_id) REFERENCES public.exercises(id) ON DELETE RESTRICT;


--
-- Name: personal_records personal_records_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal_records
    ADD CONSTRAINT personal_records_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: personal_records personal_records_workout_session_id_workout_sessions_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal_records
    ADD CONSTRAINT personal_records_workout_session_id_workout_sessions_id_fk FOREIGN KEY (workout_session_id) REFERENCES public.workout_sessions(id) ON DELETE CASCADE;


--
-- Name: personal_records personal_records_workout_set_id_workout_sets_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.personal_records
    ADD CONSTRAINT personal_records_workout_set_id_workout_sets_id_fk FOREIGN KEY (workout_set_id) REFERENCES public.workout_sets(id) ON DELETE CASCADE;


--
-- Name: refresh_tokens refresh_tokens_replaced_by_token_id_refresh_tokens_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_replaced_by_token_id_refresh_tokens_id_fk FOREIGN KEY (replaced_by_token_id) REFERENCES public.refresh_tokens(id) ON DELETE SET NULL;


--
-- Name: refresh_tokens refresh_tokens_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: routine_day_exercises routine_day_exercises_exercise_id_exercises_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.routine_day_exercises
    ADD CONSTRAINT routine_day_exercises_exercise_id_exercises_id_fk FOREIGN KEY (exercise_id) REFERENCES public.exercises(id) ON DELETE RESTRICT;


--
-- Name: routine_day_exercises routine_day_exercises_routine_day_id_routine_days_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.routine_day_exercises
    ADD CONSTRAINT routine_day_exercises_routine_day_id_routine_days_id_fk FOREIGN KEY (routine_day_id) REFERENCES public.routine_days(id) ON DELETE CASCADE;


--
-- Name: routine_days routine_days_routine_id_routines_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.routine_days
    ADD CONSTRAINT routine_days_routine_id_routines_id_fk FOREIGN KEY (routine_id) REFERENCES public.routines(id) ON DELETE CASCADE;


--
-- Name: routines routines_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.routines
    ADD CONSTRAINT routines_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_preferences user_preferences_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_preferences
    ADD CONSTRAINT user_preferences_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_profiles user_profiles_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_profiles
    ADD CONSTRAINT user_profiles_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: workout_session_exercises workout_session_exercises_exercise_id_exercises_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.workout_session_exercises
    ADD CONSTRAINT workout_session_exercises_exercise_id_exercises_id_fk FOREIGN KEY (exercise_id) REFERENCES public.exercises(id) ON DELETE RESTRICT;


--
-- Name: workout_session_exercises workout_session_exercises_workout_session_id_workout_sessions_i; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.workout_session_exercises
    ADD CONSTRAINT workout_session_exercises_workout_session_id_workout_sessions_i FOREIGN KEY (workout_session_id) REFERENCES public.workout_sessions(id) ON DELETE CASCADE;


--
-- Name: workout_sessions workout_sessions_routine_day_id_routine_days_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.workout_sessions
    ADD CONSTRAINT workout_sessions_routine_day_id_routine_days_id_fk FOREIGN KEY (routine_day_id) REFERENCES public.routine_days(id) ON DELETE SET NULL;


--
-- Name: workout_sessions workout_sessions_routine_id_routines_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.workout_sessions
    ADD CONSTRAINT workout_sessions_routine_id_routines_id_fk FOREIGN KEY (routine_id) REFERENCES public.routines(id) ON DELETE SET NULL;


--
-- Name: workout_sessions workout_sessions_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.workout_sessions
    ADD CONSTRAINT workout_sessions_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: workout_sets workout_sets_workout_session_exercise_id_workout_session_exerci; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.workout_sets
    ADD CONSTRAINT workout_sets_workout_session_exercise_id_workout_session_exerci FOREIGN KEY (workout_session_exercise_id) REFERENCES public.workout_session_exercises(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--


