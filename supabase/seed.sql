-- ==============================================================================
-- GeoCareer AR (PGRKAM) - Demo Seed Data (Punjab Locations)
-- NOTE: All seeded records are explicitly flagged with is_demo = TRUE and are
-- demonstration records only, NOT live verified government vacancies.
-- ==============================================================================

-- 1. Canonical Skills Taxonomy
INSERT INTO public.skills (name, category) VALUES
  ('JavaScript', 'software'),
  ('React Native', 'software'),
  ('Python', 'software'),
  ('SQL', 'software'),
  ('Customer Support', 'operations'),
  ('Two-Wheeler Delivery', 'gig'),
  ('Solar PV Installation', 'green_energy'),
  ('Electrical Wiring', 'trades'),
  ('CNC Machining', 'manufacturing'),
  ('Tally & GST', 'finance'),
  ('Digital Marketing', 'marketing'),
  ('IELTS Preparation', 'counselling'),
  ('Healthcare Nursing Aid', 'healthcare'),
  ('AutoCAD Drafting', 'engineering')
ON CONFLICT (name) DO NOTHING;

-- 2. Demo Skill Development Programs across Punjab (PGRKAM Demo Showcase)
INSERT INTO public.skill_programs (
  title, organizer, sector, description, duration_weeks, stipend_inr,
  city, location_name, latitude, longitude, registration_url, is_active, is_demo
) VALUES
  (
    '[DEMO] Solar PV Technician Certification',
    'Punjab Skill Development Demo Center',
    'Green Energy',
    'Hands-on rooftop solar installation and inverter maintenance training with placement assistance across Tricity.',
    8, 4500,
    'Chandigarh', 'Sector 17 Skill Center, Chandigarh', 30.7415, 76.7681,
    'https://www.pgrkam.com', TRUE, TRUE
  ),
  (
    '[DEMO] Mobile App & Cloud Fundamentals Bootcamp',
    'Mohali Youth Tech Lab (Demo)',
    'IT & Software',
    'Practical training in JavaScript, mobile UI design, and API integration for entry-level developers.',
    12, 0,
    'Mohali', 'Phase 8B Industrial Area, Mohali', 30.7089, 76.7011,
    'https://www.pgrkam.com', TRUE, TRUE
  ),
  (
    '[DEMO] Modern CNC & Precision Manufacturing Workshop',
    'Ludhiana Engineering Guild (Demo)',
    'Manufacturing',
    'Operate CNC lathes and quality inspection tools for automotive and cycle component industries.',
    6, 6000,
    'Ludhiana', 'Focal Point Phase V, Ludhiana', 30.8794, 75.9102,
    'https://www.pgrkam.com', TRUE, TRUE
  ),
  (
    '[DEMO] Hospitality & Heritage Tourism Operations',
    'Amritsar Career Academy (Demo)',
    'Tourism & Hospitality',
    'Front-desk management, spoken English, and digital booking skills for hospitality careers.',
    6, 3000,
    'Amritsar', 'Ranjit Avenue Block B, Amritsar', 31.6552, 74.8617,
    'https://www.pgrkam.com', TRUE, TRUE
  )
ON CONFLICT DO NOTHING;

-- 3. Demo Foreign Counselling Initiatives across Punjab
INSERT INTO public.counselling_programs (
  title, organizer, target_countries, description,
  city, location_name, latitude, longitude, registration_url, session_date, is_active, is_demo
) VALUES
  (
    '[DEMO] Ethical Overseas Employment & Visa Guidance Clinic',
    'Jalandhar Foreign Counselling Cell (Demo)',
    ARRAY['Canada', 'Germany', 'UK']::TEXT[],
    'Pre-departure orientation, verified employer check guidance, and skill credential assessment.',
    'Jalandhar', 'Model Town Career Hub, Jalandhar', 31.3095, 75.5764,
    'https://www.pgrkam.com', NOW() + INTERVAL '14 days', TRUE, TRUE
  ),
  (
    '[DEMO] Healthcare & Skilled Trades Global Pathways',
    'Patiala Overseas Guidance Desk (Demo)',
    ARRAY['Australia', 'Germany', 'UAE']::TEXT[],
    'Guidance on certified nursing, electrical, and automotive opportunities abroad through authorized channels.',
    'Patiala', 'Leela Bhawan Complex, Patiala', 30.3364, 76.3863,
    'https://www.pgrkam.com', NOW() + INTERVAL '21 days', TRUE, TRUE
  )
ON CONFLICT DO NOTHING;
