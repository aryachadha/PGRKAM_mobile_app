/**
 * Local offline persistence database layer (expo-sqlite)
 * Architecture initialized in Phase 1; tables and sync implemented in Phases 3-4.
 */

export const LOCAL_DB_NAME = 'geocareer_ar_cache.db';

export const PLANNED_LOCAL_TABLES = [
  'cached_opportunities',
  'saved_jobs_local',
  'recently_viewed_jobs',
  'pending_sync_queue',
];
