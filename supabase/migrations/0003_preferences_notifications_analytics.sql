-- ==============================================================================
-- GeoCareer AR (PGRKAM) - Migration 0003: Preferences, Locations, Notifications & ML Logs
-- ==============================================================================

-- 10. user_preferences
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferred_categories TEXT[] NOT NULL DEFAULT ARRAY['job', 'gig', 'skill', 'counselling']::TEXT[],
  preferred_radius_km INTEGER NOT NULL DEFAULT 15 CHECK (preferred_radius_km > 0 AND preferred_radius_km <= 250),
  preferred_cities TEXT[] NOT NULL DEFAULT ARRAY['Chandigarh', 'Mohali']::TEXT[],
  min_expected_salary INTEGER DEFAULT 0 CHECK (min_expected_salary >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. location_history
CREATE TABLE IF NOT EXISTS public.location_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  city TEXT,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  source TEXT NOT NULL DEFAULT 'gps' CHECK (source IN ('gps', 'manual')),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_location_history_user_time ON public.location_history(user_id, recorded_at DESC);

-- 12. candidate_availability (privacy-safe coarse availability for Realtime employer counts)
CREATE TABLE IF NOT EXISTS public.candidate_availability (
  candidate_id UUID PRIMARY KEY REFERENCES public.candidate_profiles(id) ON DELETE CASCADE,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  consent_granted BOOLEAN NOT NULL DEFAULT FALSE,
  coarse_city TEXT NOT NULL DEFAULT 'Chandigarh',
  -- Rounded coordinates (~1-2 km precision) to protect exact user location
  coarse_latitude DOUBLE PRECISION,
  coarse_longitude DOUBLE PRECISION,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_candidate_availability_active
  ON public.candidate_availability(is_available, consent_granted, coarse_city);

CREATE TRIGGER trg_candidate_availability_updated_at
  BEFORE UPDATE ON public.candidate_availability
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 13. notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('job', 'gig', 'skill', 'counselling', 'application', 'employer', 'reminder')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);

-- 14. notification_preferences
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  enabled_categories TEXT[] NOT NULL DEFAULT ARRAY['job', 'gig', 'skill', 'counselling', 'application']::TEXT[],
  max_daily_frequency INTEGER NOT NULL DEFAULT 5 CHECK (max_daily_frequency >= 0 AND max_daily_frequency <= 50),
  radius_km INTEGER NOT NULL DEFAULT 10 CHECK (radius_km >= 1 AND radius_km <= 200),
  quiet_hours_start TIME DEFAULT '22:00:00',
  quiet_hours_end TIME DEFAULT '07:00:00',
  expo_push_token TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_notification_preferences_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 15. user_activity
CREATE TABLE IF NOT EXISTS public.user_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
  activity_type TEXT NOT NULL CHECK (activity_type IN ('view', 'save', 'unsave', 'apply', 'ar_tap', 'external_click')),
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_activity_user ON public.user_activity(user_id, created_at DESC);

-- 16. recommendation_history
CREATE TABLE IF NOT EXISTS public.recommendation_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES public.candidate_profiles(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  total_score NUMERIC(5,2) NOT NULL CHECK (total_score >= 0 AND total_score <= 100),
  skill_score NUMERIC(5,2) DEFAULT 0,
  location_score NUMERIC(5,2) DEFAULT 0,
  experience_score NUMERIC(5,2) DEFAULT 0,
  education_score NUMERIC(5,2) DEFAULT 0,
  salary_score NUMERIC(5,2) DEFAULT 0,
  category_score NUMERIC(5,2) DEFAULT 0,
  explanation JSONB NOT NULL DEFAULT '{}'::JSONB,
  model_version TEXT NOT NULL DEFAULT 'weighted-baseline-v1',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recommendation_history_candidate
  ON public.recommendation_history(candidate_id, created_at DESC);
