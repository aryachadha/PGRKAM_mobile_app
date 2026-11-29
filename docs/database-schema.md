# GeoCareer AR – Database Schema & ER Diagram

> **Status:** Complete across Migrations `0001`–`0007` + `supabase/seed.sql` (21 normalized PostgreSQL tables, RLS enabled across all tables, 4 RPC functions).

## Entity-Relationship Diagram

```mermaid
erDiagram
    profiles ||--o| candidate_profiles : has
    profiles ||--o| employer_profiles : has
    profiles ||--o| user_preferences : configures
    profiles ||--o| notification_preferences : configures
    profiles ||--o{ notifications : receives
    profiles ||--o{ location_history : logs
    profiles ||--o{ user_activity : performs
    profiles ||--o{ messages : exchanges
    profiles ||--o{ admin_audit_logs : records

    candidate_profiles ||--o| candidate_availability : publishes
    candidate_profiles ||--o{ candidate_skills : possesses
    candidate_profiles ||--o{ applications : submits
    candidate_profiles ||--o{ saved_jobs : bookmarks
    candidate_profiles ||--o{ recommendation_history : receives

    employer_profiles ||--o{ employer_verification : submits
    employer_profiles ||--o{ jobs : posts

    jobs ||--o{ job_skills : requires
    jobs ||--o{ applications : collects
    jobs ||--o{ saved_jobs : saved_in
    jobs ||--o{ recommendation_history : scored_for
    skills ||--o{ candidate_skills : links
    skills ||--o{ job_skills : links
```

## Normalized PostgreSQL Tables (21 Total)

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
12. `candidate_availability` — Live availability & consent-scoped region (`supabase_realtime`)
13. `notifications` — User notification inbox
14. `notification_preferences` — Categories, max frequency, radius, quiet hours, push token
15. `user_activity` — Views, saves, applies, and interaction tracking
16. `recommendation_history` — Explainable match scores and factor breakdowns
17. `employer_verification` — PGRKAM admin verification records
18. `skill_programs` — Skill development initiatives across Punjab
19. `counselling_programs` — Foreign counselling & career guidance programs
20. `messages` — Candidate <-> Employer real-time chat messages (`0006`, `supabase_realtime`)
21. `admin_audit_logs` — Immutable admin moderation & verification audit log (`0007`)

## Geospatial & Governance RPCs
- `get_nearby_opportunities` (`0005`) — Bounding-box pre-filtered Haversine opportunity search
- `get_nearby_consented_candidates` (`0006`) — Privacy-safe candidate discovery (coarse coords + anonymized name only, excludes email/phone)
- `review_employer_verification` (`0007`) — Atomic admin-only verification update + audit log
- `moderate_mission_listing` (`0007`) — Atomic admin-only visibility toggle across jobs & PGRKAM programs
