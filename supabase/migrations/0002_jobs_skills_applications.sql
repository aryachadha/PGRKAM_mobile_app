-- ==============================================================================
-- GeoCareer AR (PGRKAM) - Migration 0002: Jobs, Skills, Applications & Programs
-- ==============================================================================

-- 5. skills
CREATE TABLE IF NOT EXISTS public.skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'general',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skills_category ON public.skills(category);

-- 6. candidate_skills
CREATE TABLE IF NOT EXISTS public.candidate_skills (
  candidate_id UUID NOT NULL REFERENCES public.candidate_profiles(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  proficiency_level TEXT NOT NULL DEFAULT 'intermediate' CHECK (proficiency_level IN ('beginner', 'intermediate', 'advanced')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (candidate_id, skill_id)
);

-- 4. jobs (covers jobs, gig work, skill programs, foreign counselling)
CREATE TABLE IF NOT EXISTS public.jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id UUID NOT NULL REFERENCES public.employer_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  responsibilities TEXT DEFAULT '',
  qualifications TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'job' CHECK (category IN ('job', 'gig', 'skill', 'counselling')),
  employment_type TEXT NOT NULL DEFAULT 'full_time' CHECK (employment_type IN ('full_time', 'part_time', 'gig', 'internship', 'contract', 'training')),
  min_experience_years NUMERIC(4,1) NOT NULL DEFAULT 0 CHECK (min_experience_years >= 0),
  education_required TEXT DEFAULT 'Any',
  salary_min INTEGER CHECK (salary_min IS NULL OR salary_min >= 0),
  salary_max INTEGER CHECK (salary_max IS NULL OR salary_max >= 0),
  salary_period TEXT NOT NULL DEFAULT 'mo' CHECK (salary_period IN ('hr', 'day', 'mo', 'yr', 'stipend')),
  vacancies INTEGER NOT NULL DEFAULT 1 CHECK (vacancies >= 1),
  location_name TEXT NOT NULL,
  city TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  external_apply_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  posted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deadline_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_jobs_active_category ON public.jobs(is_active, category);
CREATE INDEX IF NOT EXISTS idx_jobs_city ON public.jobs(city);
CREATE INDEX IF NOT EXISTS idx_jobs_coords ON public.jobs(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_jobs_employer ON public.jobs(employer_id);

CREATE TRIGGER trg_jobs_updated_at
  BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. job_skills
CREATE TABLE IF NOT EXISTS public.job_skills (
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  is_required BOOLEAN NOT NULL DEFAULT TRUE,
  weight NUMERIC(3,2) NOT NULL DEFAULT 1.00 CHECK (weight > 0 AND weight <= 1.00),
  PRIMARY KEY (job_id, skill_id)
);

-- 8. applications
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES public.candidate_profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'shortlisted', 'interviewing', 'rejected', 'hired', 'withdrawn')),
  cover_note TEXT DEFAULT '',
  resume_url TEXT,
  match_score NUMERIC(5,2) CHECK (match_score IS NULL OR (match_score >= 0 AND match_score <= 100)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (job_id, candidate_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_candidate ON public.applications(candidate_id);
CREATE INDEX IF NOT EXISTS idx_applications_job ON public.applications(job_id);

CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. saved_jobs
CREATE TABLE IF NOT EXISTS public.saved_jobs (
  candidate_id UUID NOT NULL REFERENCES public.candidate_profiles(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (candidate_id, job_id)
);

-- 18. skill_programs
CREATE TABLE IF NOT EXISTS public.skill_programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  organizer TEXT NOT NULL,
  sector TEXT NOT NULL,
  description TEXT NOT NULL,
  duration_weeks INTEGER CHECK (duration_weeks IS NULL OR duration_weeks > 0),
  stipend_inr INTEGER DEFAULT 0 CHECK (stipend_inr >= 0),
  city TEXT NOT NULL,
  location_name TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  registration_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  starts_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_skill_programs_city_coords ON public.skill_programs(city, latitude, longitude);

CREATE TRIGGER trg_skill_programs_updated_at
  BEFORE UPDATE ON public.skill_programs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 19. counselling_programs
CREATE TABLE IF NOT EXISTS public.counselling_programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  organizer TEXT NOT NULL,
  target_countries TEXT[] NOT NULL DEFAULT ARRAY['Canada', 'UK', 'Australia']::TEXT[],
  description TEXT NOT NULL,
  city TEXT NOT NULL,
  location_name TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  registration_url TEXT,
  session_date TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_counselling_programs_city_coords ON public.counselling_programs(city, latitude, longitude);

CREATE TRIGGER trg_counselling_programs_updated_at
  BEFORE UPDATE ON public.counselling_programs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
