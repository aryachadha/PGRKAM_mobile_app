import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { sanitizeText } from '../features/auth/schemas';

/**
 * Messaging Architecture Note (Push vs. Pull):
 * - When Supabase is configured, incoming messages arrive via Supabase Realtime WebSockets
 *   (`postgres_changes` INSERT listener on `public.messages`), avoiding battery-draining polling.
 * - On reconnect or unconfigured offline preview, threads restore from AsyncStorage (JSON)
 *   and support explicit per-message delivery states: `sending` -> `sent` -> `delivered` | `failed`.
 */

const THREAD_PREFIX = 'geocareer-chat-thread:';

function threadStorageKey(peerId, jobId) {
  return `${THREAD_PREFIX}${peerId || 'peer'}:${jobId || 'general'}`;
}

export async function fetchMessagesThread({ currentUserId, peerId, jobId }) {
  const key = threadStorageKey(peerId, jobId);

  if (isSupabaseConfigured && supabase && currentUserId && peerId) {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(
          `and(sender_id.eq.${currentUserId},receiver_id.eq.${peerId}),and(sender_id.eq.${peerId},receiver_id.eq.${currentUserId})`
        )
        .order('created_at', { ascending: true });

      if (error) throw error;
      if (data) {
        await AsyncStorage.setItem(key, JSON.stringify(data));
        return data;
      }
    } catch {
      // Fall back to cached thread when offline
    }
  }

  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Ignore storage read errors
  }

  // Initial contextual greeting for demo preview when thread is empty
  const starter = [
    {
      id: `welcome-${peerId}`,
      sender_id: peerId,
      receiver_id: currentUserId || 'local-user',
      job_id: jobId || null,
      body: 'Hello! Thanks for connecting on GeoCareer AR. Feel free to share availability or interview questions here.',
      delivery_status: 'delivered',
      created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    },
  ];
  await AsyncStorage.setItem(key, JSON.stringify(starter)).catch(() => {});
  return starter;
}

export async function persistMessagesThread(peerId, jobId, messages) {
  const key = threadStorageKey(peerId, jobId);
  await AsyncStorage.setItem(key, JSON.stringify(messages)).catch(() => {});
}

export async function dispatchMessage({
  senderId,
  receiverId,
  jobId,
  body,
  simulateFailure = false,
}) {
  const cleanBody = sanitizeText(body);
  if (!cleanBody) {
    throw new Error('Message cannot be empty.');
  }

  if (simulateFailure) {
    throw new Error('Network error while sending message.');
  }

  if (isSupabaseConfigured && supabase && senderId && receiverId) {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        sender_id: senderId,
        receiver_id: receiverId,
        job_id: jobId || null,
        body: cleanBody,
        delivery_status: 'sent',
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  // Local / preview confirmation
  return {
    id: `msg-${Date.now()}`,
    sender_id: senderId || 'local-user',
    receiver_id: receiverId,
    job_id: jobId || null,
    body: cleanBody,
    delivery_status: 'delivered',
    created_at: new Date().toISOString(),
  };
}
