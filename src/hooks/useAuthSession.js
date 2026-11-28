import { useCallback, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../services/supabaseClient';
import { fetchFullProfile } from '../services/profileService';
import { useAuthStore } from '../store/authStore';

/**
 * Hydrates and subscribes to Supabase Auth session + full role profile.
 */
export function useAuthSession() {
  const session = useAuthStore((state) => state.session);
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const setSession = useAuthStore((state) => state.setSession);
  const setProfile = useAuthStore((state) => state.setProfile);
  const setInitialized = useAuthStore((state) => state.setInitialized);
  const clearSession = useAuthStore((state) => state.clearSession);

  const loadProfile = useCallback(
    async (userId) => {
      if (!userId || !isSupabaseConfigured) {
        setProfile(null);
        return null;
      }
      try {
        const full = await fetchFullProfile(userId);
        setProfile(full);
        return full;
      } catch {
        setProfile(null);
        return null;
      }
    },
    [setProfile]
  );

  useEffect(() => {
    let active = true;

    if (!isSupabaseConfigured || !supabase) {
      setInitialized(true);
      return undefined;
    }

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        const currentSession = data?.session ?? null;
        setSession(currentSession);
        if (currentSession?.user?.id) {
          await loadProfile(currentSession.user.id);
        }
        if (active) setInitialized(true);
      })
      .catch(() => {
        if (active) setInitialized(true);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!active) return;
      if (nextSession?.user) {
        setSession(nextSession);
        await loadProfile(nextSession.user.id);
      } else {
        clearSession();
      }
      setInitialized(true);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [clearSession, loadProfile, setInitialized, setSession]);

  return {
    session,
    user,
    profile,
    isInitialized,
    isAuthenticated: Boolean(session?.user),
    isConfigured: isSupabaseConfigured,
    refreshProfile: () => loadProfile(session?.user?.id),
  };
}
