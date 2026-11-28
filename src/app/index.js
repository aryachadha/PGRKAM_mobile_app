import React, { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { useOnboardingStore } from '../store/onboardingStore';
import { useAuthStore } from '../store/authStore';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { getHomeRouteForRole } from '../navigation/routes';
import { LoadingState } from '../components';

/**
 * Entry router: restores persisted onboarding & SecureStore Supabase session,
 * then directs the user to onboarding, login, role onboarding, or their workspace.
 */
export default function IndexRoute() {
  const hasCompletedOnboarding = useOnboardingStore((state) => state.hasCompletedOnboarding);
  const selectedRole = useOnboardingStore((state) => state.selectedRole);
  const session = useAuthStore((state) => state.session);
  const profile = useAuthStore((state) => state.profile);
  const isAuthInitialized = useAuthStore((state) => state.isInitialized);

  const [hydrated, setHydrated] = useState(useOnboardingStore.persist?.hasHydrated?.() ?? true);

  useEffect(() => {
    const unsub = useOnboardingStore.persist?.onFinishHydration?.(() => {
      setHydrated(true);
    });
    return () => unsub?.();
  }, []);

  if (!hydrated || !isAuthInitialized) {
    return <LoadingState message="Restoring your session..." />;
  }

  if (!hasCompletedOnboarding) {
    return <Redirect href="/onboarding" />;
  }

  if (isSupabaseConfigured) {
    if (!session?.user) {
      return <Redirect href="/(auth)/login" />;
    }
    if (profile && !profile.onboarding_completed) {
      return (
        <Redirect
          href={
            profile.role === 'employer'
              ? '/(auth)/employer-onboarding'
              : '/(auth)/candidate-onboarding'
          }
        />
      );
    }
    if (profile?.role) {
      return <Redirect href={getHomeRouteForRole(profile.role)} />;
    }
  }

  return <Redirect href={getHomeRouteForRole(selectedRole)} />;
}
