import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { focusManager } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../services/supabaseClient';
import { flushOfflineSyncQueue } from '../services/syncQueueService';

/**
 * Tracks React Native AppState background/foreground transitions:
 * - Updates TanStack Query focusManager so queries refresh cleanly on resume.
 * - Flushes queued offline mutations on foreground resume.
 * - Starts/stops Supabase JWT auto-refresh on native platforms.
 */
export function useAppLifecycle() {
  const [appState, setAppState] = useState(AppState.currentState || 'active');

  useEffect(() => {
    const handleAppStateChange = (nextState) => {
      setAppState(nextState);
      const isFocused = nextState === 'active';

      if (Platform.OS !== 'web') {
        focusManager.setFocused(isFocused);
      }

      if (isFocused) {
        flushOfflineSyncQueue().catch(() => {});
      }

      if (isSupabaseConfigured && supabase?.auth) {
        if (isFocused) {
          supabase.auth.startAutoRefresh();
        } else {
          supabase.auth.stopAutoRefresh();
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, []);

  return { appState, isForeground: appState === 'active' };
}
