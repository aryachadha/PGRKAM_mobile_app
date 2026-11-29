import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, isSupabaseConfigured } from './supabaseClient';

const SYNC_QUEUE_KEY = 'geocareer-offline-sync-queue-v1';

export async function getOfflineSyncQueue() {
  try {
    const raw = await AsyncStorage.getItem(SYNC_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function enqueueOfflineSyncAction(action) {
  if (!action?.type) return [];
  const current = await getOfflineSyncQueue();
  const next = [
    ...current.filter((item) => item.dedupeKey !== action.dedupeKey || !action.dedupeKey),
    {
      id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      ...action,
    },
  ];
  await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(next)).catch(() => {});
  return next;
}

export async function flushOfflineSyncQueue() {
  const queue = await getOfflineSyncQueue();
  if (queue.length === 0) return { processed: 0, remaining: 0 };
  if (!isSupabaseConfigured || !supabase) return { processed: 0, remaining: queue.length };

  const remaining = [];
  let processed = 0;

  for (const item of queue) {
    try {
      if (item.type === 'toggle_save' && item.payload?.candidateId && item.payload?.jobId) {
        if (item.payload.nextSaved) {
          await supabase.from('saved_jobs').upsert({
            candidate_id: item.payload.candidateId,
            job_id: item.payload.jobId,
          });
        } else {
          await supabase
            .from('saved_jobs')
            .delete()
            .eq('candidate_id', item.payload.candidateId)
            .eq('job_id', item.payload.jobId);
        }
        processed += 1;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(remaining)).catch(() => {});
  return { processed, remaining: remaining.length };
}

export async function clearOfflineSyncQueueForTests() {
  await AsyncStorage.removeItem(SYNC_QUEUE_KEY).catch(() => {});
}
