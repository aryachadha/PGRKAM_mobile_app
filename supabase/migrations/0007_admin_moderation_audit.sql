-- ==============================================================================
-- GeoCareer AR (PGRKAM) - Migration 0007: Admin Audit Logs & Moderation RPCs
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('employer', 'job', 'skill_program', 'counselling_program')),
  target_id TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created ON public.admin_audit_logs(created_at DESC);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_audit_logs_admin_only"
  ON public.admin_audit_logs FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Atomic employer verification review RPC (strictly enforces admin role)
CREATE OR REPLACE FUNCTION public.review_employer_verification(
  p_employer_id UUID,
  p_status TEXT,
  p_notes TEXT DEFAULT ''
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator privileges required to review employer verification';
  END IF;

  IF p_status NOT IN ('verified', 'rejected', 'pending') THEN
    RAISE EXCEPTION 'Invalid verification status: %', p_status;
  END IF;

  UPDATE public.employer_profiles
  SET
    verification_status = p_status,
    verified_at = CASE WHEN p_status = 'verified' THEN NOW() ELSE NULL END,
    verified_by = auth.uid()
  WHERE id = p_employer_id;

  UPDATE public.employer_verification
  SET
    status = p_status,
    reviewer_id = auth.uid(),
    review_notes = COALESCE(p_notes, '')
  WHERE employer_id = p_employer_id;

  IF NOT FOUND THEN
    INSERT INTO public.employer_verification (employer_id, status, reviewer_id, review_notes)
    VALUES (p_employer_id, p_status, auth.uid(), COALESCE(p_notes, ''));
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_type, target_id, details)
  VALUES (
    auth.uid(),
    'verification_' || p_status,
    'employer',
    p_employer_id::TEXT,
    jsonb_build_object('notes', COALESCE(p_notes, ''))
  );

  RETURN TRUE;
END;
$$;

-- Atomic listing moderation toggle RPC across jobs, skill_programs, and counselling_programs
CREATE OR REPLACE FUNCTION public.moderate_mission_listing(
  p_kind TEXT,
  p_listing_id UUID,
  p_is_active BOOLEAN,
  p_reason TEXT DEFAULT ''
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator privileges required to moderate mission listings';
  END IF;

  IF p_kind = 'job' THEN
    UPDATE public.jobs SET is_active = p_is_active WHERE id = p_listing_id;
  ELSIF p_kind = 'skill_program' THEN
    UPDATE public.skill_programs SET is_active = p_is_active WHERE id = p_listing_id;
  ELSIF p_kind = 'counselling_program' THEN
    UPDATE public.counselling_programs SET is_active = p_is_active WHERE id = p_listing_id;
  ELSE
    RAISE EXCEPTION 'Unsupported listing kind: %', p_kind;
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, target_type, target_id, details)
  VALUES (
    auth.uid(),
    CASE WHEN p_is_active THEN 'listing_approved' ELSE 'listing_suspended' END,
    p_kind,
    p_listing_id::TEXT,
    jsonb_build_object('reason', COALESCE(p_reason, ''))
  );

  RETURN TRUE;
END;
$$;
