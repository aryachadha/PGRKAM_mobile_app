-- ==============================================================================
-- GeoCareer AR (PGRKAM) - Migration 0005: Geospatial Bounding-Box & Haversine RPC
-- ==============================================================================
-- Uses indexed latitude/longitude bounding-box pre-filtering followed by exact
-- spherical Haversine distance calculations (no PostGIS extension required).

CREATE OR REPLACE FUNCTION public.get_nearby_opportunities(
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION,
  p_radius_km DOUBLE PRECISION DEFAULT 25,
  p_category TEXT DEFAULT 'all'
)
RETURNS TABLE (
  id UUID,
  source_type TEXT,
  title TEXT,
  organization_name TEXT,
  industry TEXT,
  verified_employer BOOLEAN,
  category TEXT,
  employment_type TEXT,
  min_experience_years NUMERIC,
  education_required TEXT,
  salary_min INTEGER,
  salary_max INTEGER,
  salary_period TEXT,
  vacancies INTEGER,
  location_name TEXT,
  city TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  external_apply_url TEXT,
  description TEXT,
  responsibilities TEXT,
  qualifications TEXT,
  posted_at TIMESTAMPTZ,
  deadline_at TIMESTAMPTZ,
  is_demo BOOLEAN,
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
  -- 1 degree latitude ~= 111.045 km; adjust longitude delta by cos(lat)
  lat_delta := p_radius_km / 111.045;
  lng_delta := p_radius_km / GREATEST(111.045 * COS(RADIANS(p_lat)), 0.0001);

  RETURN QUERY
  WITH unified AS (
    SELECT
      j.id,
      'job'::TEXT AS source_type,
      j.title,
      COALESCE(ep.organization_name, 'Verified Employer') AS organization_name,
      COALESCE(ep.industry, 'General') AS industry,
      (COALESCE(ep.verification_status, 'pending') = 'verified') AS verified_employer,
      j.category,
      j.employment_type,
      j.min_experience_years,
      j.education_required,
      j.salary_min,
      j.salary_max,
      j.salary_period,
      j.vacancies,
      j.location_name,
      j.city,
      j.latitude,
      j.longitude,
      j.external_apply_url,
      j.description,
      j.responsibilities,
      j.qualifications,
      j.posted_at,
      j.deadline_at,
      j.is_demo
    FROM public.jobs j
    LEFT JOIN public.employer_profiles ep ON ep.id = j.employer_id
    WHERE j.is_active = TRUE
      AND j.latitude BETWEEN (p_lat - lat_delta) AND (p_lat + lat_delta)
      AND j.longitude BETWEEN (p_lng - lng_delta) AND (p_lng + lng_delta)
      AND (p_category = 'all' OR j.category = p_category)

    UNION ALL

    SELECT
      sp.id,
      'skill_program'::TEXT AS source_type,
      sp.title,
      sp.organizer AS organization_name,
      sp.sector AS industry,
      TRUE AS verified_employer,
      'skill'::TEXT AS category,
      'training'::TEXT AS employment_type,
      0::NUMERIC AS min_experience_years,
      'Any'::TEXT AS education_required,
      sp.stipend_inr AS salary_min,
      sp.stipend_inr AS salary_max,
      'stipend'::TEXT AS salary_period,
      30 AS vacancies,
      sp.location_name,
      sp.city,
      sp.latitude,
      sp.longitude,
      sp.registration_url AS external_apply_url,
      sp.description,
      COALESCE('Duration: ' || sp.duration_weeks || ' weeks', '') AS responsibilities,
      'Open to eligible Punjab candidates'::TEXT AS qualifications,
      sp.created_at AS posted_at,
      sp.starts_at AS deadline_at,
      sp.is_demo
    FROM public.skill_programs sp
    WHERE sp.is_active = TRUE
      AND sp.latitude BETWEEN (p_lat - lat_delta) AND (p_lat + lat_delta)
      AND sp.longitude BETWEEN (p_lng - lng_delta) AND (p_lng + lng_delta)
      AND (p_category = 'all' OR p_category = 'skill')

    UNION ALL

    SELECT
      cp.id,
      'counselling_program'::TEXT AS source_type,
      cp.title,
      cp.organizer AS organization_name,
      'Foreign Counselling'::TEXT AS industry,
      TRUE AS verified_employer,
      'counselling'::TEXT AS category,
      'training'::TEXT AS employment_type,
      0::NUMERIC AS min_experience_years,
      '12th/Graduate'::TEXT AS education_required,
      NULL::INTEGER AS salary_min,
      NULL::INTEGER AS salary_max,
      'mo'::TEXT AS salary_period,
      50 AS vacancies,
      cp.location_name,
      cp.city,
      cp.latitude,
      cp.longitude,
      cp.registration_url AS external_apply_url,
      cp.description,
      'Pre-departure guidance and verified overseas pathway check'::TEXT AS responsibilities,
      'Bring valid ID and educational records'::TEXT AS qualifications,
      cp.created_at AS posted_at,
      cp.session_date AS deadline_at,
      cp.is_demo
    FROM public.counselling_programs cp
    WHERE cp.is_active = TRUE
      AND cp.latitude BETWEEN (p_lat - lat_delta) AND (p_lat + lat_delta)
      AND cp.longitude BETWEEN (p_lng - lng_delta) AND (p_lng + lng_delta)
      AND (p_category = 'all' OR p_category = 'counselling')
  ),
  with_dist AS (
    SELECT
      u.*,
      ROUND(
        (
          6371.0 * 2.0 * ASIN(
            SQRT(
              LEAST(
                1.0,
                POWER(SIN(RADIANS(u.latitude - p_lat) / 2.0), 2) +
                COS(RADIANS(p_lat)) * COS(RADIANS(u.latitude)) *
                POWER(SIN(RADIANS(u.longitude - p_lng) / 2.0), 2)
              )
            )
          )
        )::NUMERIC,
        2
      )::DOUBLE PRECISION AS calculated_km
    FROM unified u
  )
  SELECT
    w.id,
    w.source_type,
    w.title,
    w.organization_name,
    w.industry,
    w.verified_employer,
    w.category,
    w.employment_type,
    w.min_experience_years,
    w.education_required,
    w.salary_min,
    w.salary_max,
    w.salary_period,
    w.vacancies,
    w.location_name,
    w.city,
    w.latitude,
    w.longitude,
    w.external_apply_url,
    w.description,
    w.responsibilities,
    w.qualifications,
    w.posted_at,
    w.deadline_at,
    w.is_demo,
    w.calculated_km AS distance_km
  FROM with_dist w
  WHERE w.calculated_km <= p_radius_km
  ORDER BY w.calculated_km ASC, w.posted_at DESC;
END;
$$;
