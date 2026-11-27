# GeoCareer AR – Database Schema (Planned for Phase 2+)

> **Status:** Planned & Documented in Phase 1; migrations and RLS policies will be implemented in Phase 2 (`supabase/migrations/`).

## Core Tables

1. `profiles` — Base identity mapped to `auth.users` (`id`, `role`, `full_name`, `email`, `phone`, `avatar_url`, `created_at`, `updated_at`)
2. `candidate_profiles` — Education, experience years, expected salary, employment type, resume URL, languages, availability & location-sharing consent
3. `employer_profiles` — Organization name, industry, contact details, company description, location, verification status
4. `jobs` — Job/gig/program listings with coordinates (`latitude`, `longitude`), salary range, experience, education, vacancies, deadline, `is_demo` flag
5. `skills` — Canonical skills taxonomy
6. `candidate_skills` — Candidate-to-skill mapping with proficiency
7. `job_skills` — Job-to-skill mapping with importance weight
8. `applications` — Candidate applications and lifecycle status
9. `saved_jobs` — Bookmarked opportunities
10. `user_preferences` — Preferred categories, locations, radius, salary
11. `location_history` — Opt-in coarse location history (privacy-protected)
12. `candidate_availability` — Live availability & consent-scoped region
13. `notifications` — User notification inbox
14. `notification_preferences` — Categories, max frequency, radius, quiet hours
15. `user_activity` — Views, clicks, and recommendation feedback
16. `recommendation_history` — Explainable match scores and factor breakdowns
17. `employer_verification` — PGRKAM admin verification records
18. `skill_programs` — Skill development initiatives across Punjab
19. `counselling_programs` — Foreign counselling & career guidance programs
