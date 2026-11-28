-- ==============================================================================
-- GeoCareer AR (PGRKAM) - Migration 0001: Core Auth, Profiles & Verification
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. profiles (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'candidate' CHECK (role IN ('candidate', 'employer', 'admin')),
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  avatar_url TEXT,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. candidate_profiles
CREATE TABLE IF NOT EXISTS public.candidate_profiles (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  headline TEXT DEFAULT '',
  education TEXT DEFAULT '',
  experience_years NUMERIC(4,1) NOT NULL DEFAULT 0 CHECK (experience_years >= 0 AND experience_years <= 60),
  preferred_job_categories TEXT[] NOT NULL DEFAULT ARRAY['job']::TEXT[],
  preferred_locations TEXT[] NOT NULL DEFAULT ARRAY['Chandigarh']::TEXT[],
  expected_salary_min INTEGER CHECK (expected_salary_min IS NULL OR expected_salary_min >= 0),
  expected_salary_max INTEGER CHECK (expected_salary_max IS NULL OR expected_salary_max >= 0),
  employment_type TEXT NOT NULL DEFAULT 'full_time' CHECK (employment_type IN ('full_time', 'part_time', 'gig', 'internship', 'contract')),
  resume_url TEXT,
  languages TEXT[] NOT NULL DEFAULT ARRAY['English', 'Punjabi', 'Hindi']::TEXT[],
  availability_status TEXT NOT NULL DEFAULT 'available' CHECK (availability_status IN ('available', 'open_to_offers', 'not_looking')),
  location_consent BOOLEAN NOT NULL DEFAULT FALSE,
  city TEXT DEFAULT 'Chandigarh',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  profile_completion INTEGER NOT NULL DEFAULT 20 CHECK (profile_completion >= 0 AND profile_completion <= 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_candidate_profiles_city ON public.candidate_profiles(city);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_consent_avail
  ON public.candidate_profiles(location_consent, availability_status);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_coords
  ON public.candidate_profiles(latitude, longitude)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

CREATE TRIGGER trg_candidate_profiles_updated_at
  BEFORE UPDATE ON public.candidate_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. employer_profiles
CREATE TABLE IF NOT EXISTS public.employer_profiles (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  organization_name TEXT NOT NULL DEFAULT '',
  industry TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  contact_phone TEXT DEFAULT '',
  website_url TEXT DEFAULT '',
  company_description TEXT DEFAULT '',
  organization_location TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT 'Chandigarh',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employer_profiles_verification ON public.employer_profiles(verification_status);
CREATE INDEX IF NOT EXISTS idx_employer_profiles_city ON public.employer_profiles(city);

CREATE TRIGGER trg_employer_profiles_updated_at
  BEFORE UPDATE ON public.employer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Prevent employers from self-promoting verification_status without admin/service role
CREATE OR REPLACE FUNCTION public.guard_employer_verification_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_role TEXT;
BEGIN
  IF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
    SELECT role INTO caller_role FROM public.profiles WHERE id = auth.uid();
    IF auth.uid() IS NOT NULL AND COALESCE(caller_role, '') <> 'admin' THEN
      RAISE EXCEPTION 'Only administrators can modify employer verification_status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_employer_verification_status
  BEFORE UPDATE ON public.employer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_employer_verification_status();

-- 17. employer_verification
CREATE TABLE IF NOT EXISTS public.employer_verification (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id UUID NOT NULL REFERENCES public.employer_profiles(id) ON DELETE CASCADE,
  registration_number TEXT,
  submitted_document_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  reviewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employer_verification_employer ON public.employer_verification(employer_id);
CREATE INDEX IF NOT EXISTS idx_employer_verification_status ON public.employer_verification(status);

CREATE TRIGGER trg_employer_verification_updated_at
  BEFORE UPDATE ON public.employer_verification
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Automatic profile & role record creation when a user registers via Supabase Auth.
-- Never permits self-registration as 'admin'.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role TEXT;
  safe_role TEXT;
  user_full_name TEXT;
BEGIN
  requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'candidate');
  IF requested_role = 'employer' THEN
    safe_role := 'employer';
  ELSE
    safe_role := 'candidate';
  END IF;

  user_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', '');

  INSERT INTO public.profiles (id, role, full_name, email, phone, email_verified)
  VALUES (
    NEW.id,
    safe_role,
    user_full_name,
    COALESCE(NEW.email, ''),
    NEW.raw_user_meta_data->>'phone',
    (NEW.email_confirmed_at IS NOT NULL)
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    email_verified = EXCLUDED.email_verified;

  IF safe_role = 'employer' THEN
    INSERT INTO public.employer_profiles (id, contact_email)
    VALUES (NEW.id, COALESCE(NEW.email, ''))
    ON CONFLICT (id) DO NOTHING;
  ELSE
    INSERT INTO public.candidate_profiles (id)
    VALUES (NEW.id)
    ON CONFLICT (id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Sync email verification updates from auth.users
CREATE OR REPLACE FUNCTION public.handle_auth_user_updated()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET
    email_verified = (NEW.email_confirmed_at IS NOT NULL),
    email = COALESCE(NEW.email, email)
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_updated ON auth.users;
CREATE TRIGGER on_auth_user_updated
  AFTER UPDATE OF email_confirmed_at, email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_updated();
