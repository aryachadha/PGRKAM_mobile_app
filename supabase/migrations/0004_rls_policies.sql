-- ==============================================================================
-- GeoCareer AR (PGRKAM) - Migration 0004: Row Level Security & Storage Policies
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_employer()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'employer'
  );
$$;

-- Enable RLS across all 19 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employer_verification ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.counselling_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.location_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendation_history ENABLE ROW LEVEL SECURITY;

-- 1. profiles policies
CREATE POLICY "profiles_select_own_or_admin"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    auth.uid() = id AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
    OR public.is_admin()
  );

-- 2. candidate_profiles policies
CREATE POLICY "candidate_profiles_select_own_consented_or_admin"
  ON public.candidate_profiles FOR SELECT
  USING (
    auth.uid() = id
    OR public.is_admin()
    OR (
      public.is_employer()
      AND location_consent = TRUE
      AND availability_status <> 'not_looking'
    )
  );

CREATE POLICY "candidate_profiles_insert_own"
  ON public.candidate_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "candidate_profiles_update_own"
  ON public.candidate_profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- 3. employer_profiles policies
CREATE POLICY "employer_profiles_select_authenticated"
  ON public.employer_profiles FOR SELECT
  USING (
    auth.uid() = id
    OR verification_status = 'verified'
    OR public.is_admin()
  );

CREATE POLICY "employer_profiles_insert_own"
  ON public.employer_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "employer_profiles_update_own_or_admin"
  ON public.employer_profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- 17. employer_verification policies
CREATE POLICY "employer_verification_select_own_or_admin"
  ON public.employer_verification FOR SELECT
  USING (auth.uid() = employer_id OR public.is_admin());

CREATE POLICY "employer_verification_insert_own"
  ON public.employer_verification FOR INSERT
  WITH CHECK (auth.uid() = employer_id AND status = 'pending');

CREATE POLICY "employer_verification_update_admin"
  ON public.employer_verification FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5. skills policies
CREATE POLICY "skills_select_all"
  ON public.skills FOR SELECT
  USING (TRUE);

CREATE POLICY "skills_manage_admin"
  ON public.skills FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 6. candidate_skills policies
CREATE POLICY "candidate_skills_select_own_or_consented"
  ON public.candidate_skills FOR SELECT
  USING (
    auth.uid() = candidate_id
    OR public.is_admin()
    OR (
      public.is_employer()
      AND EXISTS (
        SELECT 1 FROM public.candidate_profiles cp
        WHERE cp.id = candidate_skills.candidate_id
          AND cp.location_consent = TRUE
          AND cp.availability_status <> 'not_looking'
      )
    )
  );

CREATE POLICY "candidate_skills_manage_own"
  ON public.candidate_skills FOR ALL
  USING (auth.uid() = candidate_id)
  WITH CHECK (auth.uid() = candidate_id);

-- 4. jobs policies
CREATE POLICY "jobs_select_active_or_owner"
  ON public.jobs FOR SELECT
  USING (is_active = TRUE OR auth.uid() = employer_id OR public.is_admin());

CREATE POLICY "jobs_insert_employer"
  ON public.jobs FOR INSERT
  WITH CHECK (auth.uid() = employer_id AND public.is_employer());

CREATE POLICY "jobs_update_owner_or_admin"
  ON public.jobs FOR UPDATE
  USING (auth.uid() = employer_id OR public.is_admin())
  WITH CHECK (auth.uid() = employer_id OR public.is_admin());

CREATE POLICY "jobs_delete_owner_or_admin"
  ON public.jobs FOR DELETE
  USING (auth.uid() = employer_id OR public.is_admin());

-- 7. job_skills policies
CREATE POLICY "job_skills_select_all"
  ON public.job_skills FOR SELECT
  USING (TRUE);

CREATE POLICY "job_skills_manage_owner"
  ON public.job_skills FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = job_skills.job_id AND (j.employer_id = auth.uid() OR public.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = job_skills.job_id AND (j.employer_id = auth.uid() OR public.is_admin())
    )
  );

-- 8. applications policies
CREATE POLICY "applications_select_candidate_employer_or_admin"
  ON public.applications FOR SELECT
  USING (
    auth.uid() = candidate_id
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = applications.job_id AND j.employer_id = auth.uid()
    )
  );

CREATE POLICY "applications_insert_candidate"
  ON public.applications FOR INSERT
  WITH CHECK (auth.uid() = candidate_id);

CREATE POLICY "applications_update_candidate_or_employer"
  ON public.applications FOR UPDATE
  USING (
    auth.uid() = candidate_id
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = applications.job_id AND j.employer_id = auth.uid()
    )
  );

-- 9. saved_jobs policies
CREATE POLICY "saved_jobs_manage_own"
  ON public.saved_jobs FOR ALL
  USING (auth.uid() = candidate_id)
  WITH CHECK (auth.uid() = candidate_id);

-- 18 & 19. skill_programs & counselling_programs
CREATE POLICY "skill_programs_select_active"
  ON public.skill_programs FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "skill_programs_manage_admin"
  ON public.skill_programs FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "counselling_programs_select_active"
  ON public.counselling_programs FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "counselling_programs_manage_admin"
  ON public.counselling_programs FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 10, 11, 13, 14, 15, 16. user-owned private tables
CREATE POLICY "user_preferences_manage_own"
  ON public.user_preferences FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "location_history_manage_own"
  ON public.location_history FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "candidate_availability_select_consented"
  ON public.candidate_availability FOR SELECT
  USING (
    auth.uid() = candidate_id
    OR public.is_admin()
    OR (public.is_employer() AND consent_granted = TRUE AND is_available = TRUE)
  );

CREATE POLICY "candidate_availability_manage_own"
  ON public.candidate_availability FOR ALL
  USING (auth.uid() = candidate_id)
  WITH CHECK (auth.uid() = candidate_id);

CREATE POLICY "notifications_manage_own"
  ON public.notifications FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "notification_preferences_manage_own"
  ON public.notification_preferences FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_activity_manage_own"
  ON public.user_activity FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "recommendation_history_select_own"
  ON public.recommendation_history FOR SELECT
  USING (auth.uid() = candidate_id OR public.is_admin());

CREATE POLICY "recommendation_history_insert_own"
  ON public.recommendation_history FOR INSERT
  WITH CHECK (auth.uid() = candidate_id OR public.is_admin());

-- Storage Buckets for Avatars & Resumes (safe idempotent setup)
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('resumes', 'resumes', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "avatars_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "avatars_user_upload_own"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid()::TEXT = (storage.foldername(name))[1]
  );

CREATE POLICY "avatars_user_update_own"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'avatars'
    AND auth.uid()::TEXT = (storage.foldername(name))[1]
  );
