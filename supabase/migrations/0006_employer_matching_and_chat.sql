-- ==============================================================================
-- GeoCareer AR (PGRKAM) - Migration 0006: Candidate Discovery RPC, Messages & Realtime
-- ==============================================================================

-- 1. Privacy-Safe Nearby Consented Candidate Discovery RPC
-- Never exposes exact GPS coordinates, email, or phone in discovery results.
CREATE OR REPLACE FUNCTION public.get_nearby_consented_candidates(
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION,
  p_radius_km DOUBLE PRECISION DEFAULT 25,
  p_min_exp NUMERIC DEFAULT 0
)
RETURNS TABLE (
  candidate_id UUID,
  display_name TEXT,
  headline TEXT,
  education TEXT,
  experience_years NUMERIC,
  availability_status TEXT,
  coarse_city TEXT,
  coarse_latitude DOUBLE PRECISION,
  coarse_longitude DOUBLE PRECISION,
  skills TEXT[],
  distance_km DOUBLE PRECISION
)
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  lat_delta DOUBLE PRECISION;
  lng_delta DOUBLE PRECISION;
BEGIN
  lat_delta := p_radius_km / 111.045;
  lng_delta := p_radius_km / GREATEST(111.045 * COS(RADIANS(p_lat)), 0.0001);

  RETURN QUERY
  WITH base AS (
    SELECT
      cp.id AS candidate_id,
      -- Anonymized privacy-safe display name (e.g., "Simranpreet K.")
      CASE
        WHEN POSITION(' ' IN TRIM(p.full_name)) > 0 THEN
          SPLIT_PART(TRIM(p.full_name), ' ', 1) || ' ' || LEFT(SPLIT_PART(TRIM(p.full_name), ' ', 2), 1) || '.'
        ELSE
          COALESCE(NULLIF(TRIM(p.full_name), ''), 'Candidate')
      END AS display_name,
      COALESCE(cp.headline, 'Job Seeker') AS headline,
      COALESCE(cp.education, 'Not specified') AS education,
      cp.experience_years,
      cp.availability_status,
      COALESCE(ca.coarse_city, cp.city, 'Punjab') AS coarse_city,
      COALESCE(ca.coarse_latitude, ROUND(cp.latitude::NUMERIC, 2)::DOUBLE PRECISION) AS coarse_latitude,
      COALESCE(ca.coarse_longitude, ROUND(cp.longitude::NUMERIC, 2)::DOUBLE PRECISION) AS coarse_longitude,
      ARRAY(
        SELECT s.name
        FROM public.candidate_skills cs
        JOIN public.skills s ON s.id = cs.skill_id
        WHERE cs.candidate_id = cp.id
      ) AS skills
    FROM public.candidate_profiles cp
    JOIN public.profiles p ON p.id = cp.id
    LEFT JOIN public.candidate_availability ca ON ca.candidate_id = cp.id
    WHERE cp.location_consent = TRUE
      AND cp.availability_status <> 'not_looking'
      AND cp.experience_years >= p_min_exp
      AND cp.latitude IS NOT NULL
      AND cp.longitude IS NOT NULL
      AND cp.latitude BETWEEN (p_lat - lat_delta) AND (p_lat + lat_delta)
      AND cp.longitude BETWEEN (p_lng - lng_delta) AND (p_lng + lng_delta)
  ),
  with_dist AS (
    SELECT
      b.*,
      ROUND(
        (
          6371.0 * 2.0 * ASIN(
            SQRT(
              LEAST(
                1.0,
                POWER(SIN(RADIANS(b.coarse_latitude - p_lat) / 2.0), 2) +
                COS(RADIANS(p_lat)) * COS(RADIANS(b.coarse_latitude)) *
                POWER(SIN(RADIANS(b.coarse_longitude - p_lng) / 2.0), 2)
              )
            )
          )
        )::NUMERIC,
        2
      )::DOUBLE PRECISION AS calculated_km
    FROM base b
  )
  SELECT
    w.candidate_id,
    w.display_name,
    w.headline,
    w.education,
    w.experience_years,
    w.availability_status,
    w.coarse_city,
    w.coarse_latitude,
    w.coarse_longitude,
    w.skills,
    w.calculated_km AS distance_km
  FROM with_dist w
  WHERE w.calculated_km <= p_radius_km
  ORDER BY w.calculated_km ASC;
END;
$$;

-- 2. Candidate <-> Employer Real-Time Messages Table
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
  body TEXT NOT NULL CHECK (LENGTH(TRIM(body)) > 0 AND LENGTH(body) <= 2000),
  delivery_status TEXT NOT NULL DEFAULT 'sent' CHECK (delivery_status IN ('sent', 'delivered', 'read')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_participants_time
  ON public.messages(sender_id, receiver_id, created_at ASC);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "messages_select_participants"
  ON public.messages FOR SELECT
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id OR public.is_admin());

CREATE POLICY "messages_insert_sender"
  ON public.messages FOR INSERT
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "messages_update_receiver_status"
  ON public.messages FOR UPDATE
  USING (auth.uid() = receiver_id OR auth.uid() = sender_id);

-- 3. Enable Supabase Realtime publications for live availability, applications, and chat
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.candidate_availability;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.applications;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
