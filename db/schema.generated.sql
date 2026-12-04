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
-- Name: body_weight_logs body_weight_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.body_weight_logs
    ADD CONSTRAINT body_weight_logs_pkey PRIMARY KEY (id);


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
-- Name: body_weight_logs_user_recorded_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX body_weight_logs_user_recorded_idx ON public.body_weight_logs USING btree (user_id, recorded_at DESC NULLS LAST, created_at DESC NULLS LAST);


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
-- Name: body_weight_logs body_weight_logs_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.body_weight_logs
    ADD CONSTRAINT body_weight_logs_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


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
-- PostgreSQL database dump complete
--


