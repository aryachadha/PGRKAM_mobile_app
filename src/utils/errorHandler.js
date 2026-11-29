/**
 * Normalizes Supabase, network, timeout, and validation errors into clean user-facing messages
 * without exposing raw SQL codes or stack internals.
 */
export function normalizeAppError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (typeof error === 'string') return error;

  const code = error.code || '';
  const msg = String(error.message || '');

  if (error.name === 'AbortError' || /timeout/i.test(msg)) {
    return 'Request timed out. Check your network connection and retry.';
  }
  if (/network request failed|failed to fetch|offline/i.test(msg)) {
    return 'You appear to be offline. Changes will stay saved locally until you reconnect.';
  }
  if (code === '23505') {
    return 'This record already exists.';
  }
  if (code === '42501' || /permission denied|row-level security/i.test(msg)) {
    return 'You do not have permission to perform this action.';
  }

  return msg || fallback;
}
