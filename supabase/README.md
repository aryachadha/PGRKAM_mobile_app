# GeoCareer AR – Supabase Migrations & Seed Data

## Applying Migrations

Apply migrations in order inside your Supabase SQL Editor or via Supabase CLI (`supabase db push`):

1. `supabase/migrations/0001_core_auth_and_profiles.sql` — `profiles`, `candidate_profiles`, `employer_profiles`, `employer_verification`, `handle_new_user()` auth trigger
2. `supabase/migrations/0002_jobs_skills_applications.sql` — `skills`, `candidate_skills`, `jobs`, `job_skills`, `applications`, `saved_jobs`, `skill_programs`, `counselling_programs`
3. `supabase/migrations/0003_preferences_notifications_analytics.sql` — `user_preferences`, `location_history`, `candidate_availability`, `notifications`, `notification_preferences`, `user_activity`, `recommendation_history`
4. `supabase/migrations/0004_rls_policies.sql` — Row Level Security across all 19 tables + `avatars` and `resumes` storage policies
5. `supabase/migrations/0005_geospatial_rpc.sql` — Indexed bounding-box + exact Haversine `get_nearby_opportunities` PostgreSQL RPC
6. `supabase/migrations/0006_employer_matching_and_chat.sql` — Privacy-safe `get_nearby_consented_candidates` RPC, `messages` table with RLS, and Supabase Realtime publication setup

## Seeding Demo Punjab Data

Run `supabase/seed.sql` after migrations to populate skills, demo skill development programs, and demo foreign counselling initiatives across Chandigarh, Mohali, Ludhiana, Amritsar, Jalandhar, and Patiala. All demo items are flagged with `is_demo = TRUE`.
