import { Platform } from 'react-native';

export const LOCAL_DB_NAME = 'geocareer_ar_cache.db';

export const PLANNED_LOCAL_TABLES = [
  'cached_opportunities',
  'saved_jobs_local',
  'recently_viewed_jobs',
  'applications_local',
];

let dbPromise = null;

// In-memory fallback for environments where expo-sqlite native module is unavailable (e.g., web/Jest)
const memoryStore = {
  opportunities: new Map(),
  savedIds: new Set(),
  recentlyViewed: [],
  applications: new Map(),
};

async function getDatabase() {
  if (Platform.OS === 'web') return null;

  if (!dbPromise) {
    dbPromise = (async () => {
      try {
        const SQLite = await import('expo-sqlite');
        const db = await SQLite.openDatabaseAsync(LOCAL_DB_NAME);
        await db.execAsync(`
          PRAGMA journal_mode = WAL;
          CREATE TABLE IF NOT EXISTS cached_opportunities (
            id TEXT PRIMARY KEY NOT NULL,
            payload TEXT NOT NULL,
            updated_at INTEGER NOT NULL
          );
          CREATE TABLE IF NOT EXISTS saved_jobs_local (
            job_id TEXT PRIMARY KEY NOT NULL,
            saved_at INTEGER NOT NULL
          );
          CREATE TABLE IF NOT EXISTS recently_viewed_jobs (
            job_id TEXT PRIMARY KEY NOT NULL,
            payload TEXT NOT NULL,
            viewed_at INTEGER NOT NULL
          );
          CREATE TABLE IF NOT EXISTS applications_local (
            job_id TEXT PRIMARY KEY NOT NULL,
            payload TEXT NOT NULL,
            applied_at INTEGER NOT NULL
          );
        `);
        return db;
      } catch {
        return null;
      }
    })();
  }
  return dbPromise;
}

export async function cacheOpportunitiesLocally(opportunities = []) {
  const now = Date.now();
  opportunities.forEach((item) => memoryStore.opportunities.set(item.id, item));

  const db = await getDatabase();
  if (!db) return;

  for (const item of opportunities) {
    await db.runAsync(
      'INSERT OR REPLACE INTO cached_opportunities (id, payload, updated_at) VALUES (?, ?, ?)',
      [item.id, JSON.stringify(item), now]
    );
  }
}

export async function getCachedOpportunitiesLocally() {
  const db = await getDatabase();
  if (!db) {
    return Array.from(memoryStore.opportunities.values());
  }
  const rows = await db.getAllAsync(
    'SELECT payload FROM cached_opportunities ORDER BY updated_at DESC'
  );
  return rows
    .map((r) => {
      try {
        return JSON.parse(r.payload);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

export async function setSavedJobLocally(jobId, isSaved) {
  if (isSaved) {
    memoryStore.savedIds.add(jobId);
  } else {
    memoryStore.savedIds.delete(jobId);
  }

  const db = await getDatabase();
  if (!db) return;

  if (isSaved) {
    await db.runAsync('INSERT OR REPLACE INTO saved_jobs_local (job_id, saved_at) VALUES (?, ?)', [
      jobId,
      Date.now(),
    ]);
  } else {
    await db.runAsync('DELETE FROM saved_jobs_local WHERE job_id = ?', [jobId]);
  }
}

export async function getSavedJobIdsLocally() {
  const db = await getDatabase();
  if (!db) {
    return Array.from(memoryStore.savedIds);
  }
  const rows = await db.getAllAsync('SELECT job_id FROM saved_jobs_local ORDER BY saved_at DESC');
  return rows.map((r) => r.job_id);
}

export async function recordRecentlyViewedLocally(job) {
  if (!job?.id) return;
  const now = Date.now();
  memoryStore.recentlyViewed = [
    { ...job, viewedAt: now },
    ...memoryStore.recentlyViewed.filter((j) => j.id !== job.id),
  ].slice(0, 15);

  const db = await getDatabase();
  if (!db) return;

  await db.runAsync(
    'INSERT OR REPLACE INTO recently_viewed_jobs (job_id, payload, viewed_at) VALUES (?, ?, ?)',
    [job.id, JSON.stringify(job), now]
  );
}

export async function getRecentlyViewedLocally() {
  const db = await getDatabase();
  if (!db) {
    return memoryStore.recentlyViewed;
  }
  const rows = await db.getAllAsync(
    'SELECT payload, viewed_at FROM recently_viewed_jobs ORDER BY viewed_at DESC LIMIT 15'
  );
  return rows
    .map((r) => {
      try {
        return { ...JSON.parse(r.payload), viewedAt: r.viewed_at };
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

export async function saveLocalApplication(application) {
  if (!application?.job_id) return;
  const now = Date.now();
  memoryStore.applications.set(application.job_id, application);

  const db = await getDatabase();
  if (!db) return;

  await db.runAsync(
    'INSERT OR REPLACE INTO applications_local (job_id, payload, applied_at) VALUES (?, ?, ?)',
    [application.job_id, JSON.stringify(application), now]
  );
}

export async function getLocalApplications() {
  const db = await getDatabase();
  if (!db) {
    return Array.from(memoryStore.applications.values());
  }
  const rows = await db.getAllAsync(
    'SELECT payload FROM applications_local ORDER BY applied_at DESC'
  );
  return rows
    .map((r) => {
      try {
        return JSON.parse(r.payload);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

export function resetLocalMemoryCacheForTests() {
  memoryStore.opportunities.clear();
  memoryStore.savedIds.clear();
  memoryStore.recentlyViewed = [];
  memoryStore.applications.clear();
}
