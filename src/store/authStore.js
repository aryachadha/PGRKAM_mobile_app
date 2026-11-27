import { create } from 'zustand';

/**
 * Runtime session state (tokens persisted separately in SecureStore via Supabase adapter).
 * Full Supabase authentication flows will be wired in Phase 2.
 */
export const useAuthStore = create((set) => ({
  session: null,
  user: null,
  profile: null,
  isInitialized: false,
  setSession: (session) => set({ session, user: session?.user ?? null }),
  setProfile: (profile) => set({ profile }),
  setInitialized: (isInitialized) => set({ isInitialized }),
  clearSession: () => set({ session: null, user: null, profile: null }),
}));
