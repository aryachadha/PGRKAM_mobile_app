import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const LOCAL_DB_NAME = 'geocareer_ar_cache.db';
const FALLBACK_STORAGE_KEY = 'geocareer-sqlite-fallback-v1';

export const PLANNED_LOCAL_TABLES = [
  'cached_opportunities',
  'saved_jobs_local',
  'recently_viewed_jobs',
  'applications_local',
];

let dbPromise = null;
let fallbackHydrated = false;

// AsyncStorage-backed fallback for environments where expo-sqlite native module is unavailable
const memoryStore = {
  opportunities: new Map(),
  savedIds: new Set(),
  recentlyViewed: [],
  applications: new Map(),
};

async function ensureFallbackHydrated() {
  if (fallbackHydrated) return;
  fallbackHydrated = true;
  try {
    const raw = await AsyncStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.opportunities)) {
      parsed.opportunities.forEach(
        (item) => item?.id && memoryStore.opportunities.set(item.id, item)
      );
    }
    if (Array.isArray(parsed.savedIds)) {
      parsed.savedIds.forEach((id) => memoryStore.savedIds.add(id));
    }
    if (Array.isArray(parsed.recentlyViewed)) {
      memoryStore.recentlyViewed = parsed.recentlyViewed;
    }
    if (Array.isArray(parsed.applications)) {
      parsed.applications.forEach(
        (app) => app?.job_id && memoryStore.applications.set(app.job_id, app)
      );
    }
  } catch {
    // Keep clean store on malformed snapshot
  }
}

async function persistFallbackSnapshot() {
  try {
    const snapshot = {
      opportunities: Array.from(memoryStore.opportunities.values()),
      savedIds: Array.from(memoryStore.savedIds),
      recentlyViewed: memoryStore.recentlyViewed,
      applications: Array.from(memoryStore.applications.values()),
    };
    await AsyncStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage write errors in restricted tests
  }
}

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
  await ensureFallbackHydrated();
  const now = Date.now();
  opportunities.forEach((item) => memoryStore.opportunities.set(item.id, item));

  const db = await getDatabase();
  if (!db) {
    await persistFallbackSnapshot();
    return;
  }

  for (const item of opportunities) {
    await db.runAsync(
      'INSERT OR REPLACE INTO cached_opportunities (id, payload, updated_at) VALUES (?, ?, ?)',
      [item.id, JSON.stringify(item), now]
    );
  }
}

export async function getCachedOpportunitiesLocally() {
  await ensureFallbackHydrated();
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
  await ensureFallbackHydrated();
  if (isSaved) {
    memoryStore.savedIds.add(jobId);
  } else {
    memoryStore.savedIds.delete(jobId);
  }

  const db = await getDatabase();
  if (!db) {
    await persistFallbackSnapshot();
    return;
  }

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
  await ensureFallbackHydrated();
  const db = await getDatabase();
  if (!db) {
    return Array.from(memoryStore.savedIds);
  }
  const rows = await db.getAllAsync('SELECT job_id FROM saved_jobs_local ORDER BY saved_at DESC');
  return rows.map((r) => r.job_id);
}

export async function recordRecentlyViewedLocally(job) {
  if (!job?.id) return;
  await ensureFallbackHydrated();
  const now = Date.now();
  memoryStore.recentlyViewed = [
    { ...job, viewedAt: now },
    ...memoryStore.recentlyViewed.filter((j) => j.id !== job.id),
  ].slice(0, 15);

  const db = await getDatabase();
  if (!db) {
    await persistFallbackSnapshot();
    return;
  }

  await db.runAsync(
    'INSERT OR REPLACE INTO recently_viewed_jobs (job_id, payload, viewed_at) VALUES (?, ?, ?)',
    [job.id, JSON.stringify(job), now]
  );
}

export async function getRecentlyViewedLocally() {
  await ensureFallbackHydrated();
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
  await ensureFallbackHydrated();
  const now = Date.now();
  memoryStore.applications.set(application.job_id, application);

  const db = await getDatabase();
  if (!db) {
    await persistFallbackSnapshot();
    return;
  }

  await db.runAsync(
    'INSERT OR REPLACE INTO applications_local (job_id, payload, applied_at) VALUES (?, ?, ?)',
    [application.job_id, JSON.stringify(application), now]
  );
}

export async function getLocalApplications() {
  await ensureFallbackHydrated();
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
  fallbackHydrated = true;
  memoryStore.opportunities.clear();
  memoryStore.savedIds.clear();
  memoryStore.recentlyViewed = [];
  memoryStore.applications.clear();
  AsyncStorage.removeItem(FALLBACK_STORAGE_KEY).catch(() => {});
}
