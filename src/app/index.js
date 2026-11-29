import React, { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { useOnboardingStore } from '../store/onboardingStore';
import { useThemeStore } from '../store/themeStore';
import { useLocationStore } from '../store/locationStore';
import { useNotificationStore } from '../store/notificationStore';
import { useFilterStore } from '../store/filterStore';
import { useAuthStore } from '../store/authStore';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { getHomeRouteForRole } from '../navigation/routes';
import { LoadingState } from '../components';

function areAllStoresHydrated() {
  return [
    useOnboardingStore,
    useThemeStore,
    useLocationStore,
    useNotificationStore,
    useFilterStore,
  ].every((store) => store.persist?.hasHydrated?.() ?? true);
}

/**
 * Entry router: waits for all persisted AsyncStorage Zustand stores + SecureStore auth session,
 * then directs the user to onboarding, login, role onboarding, or their workspace.
 */
export default function IndexRoute() {
  const hasCompletedOnboarding = useOnboardingStore((state) => state.hasCompletedOnboarding);
  const selectedRole = useOnboardingStore((state) => state.selectedRole);
  const session = useAuthStore((state) => state.session);
  const profile = useAuthStore((state) => state.profile);
  const isAuthInitialized = useAuthStore((state) => state.isInitialized);

  const [hydrated, setHydrated] = useState(areAllStoresHydrated);

  useEffect(() => {
    const stores = [
      useOnboardingStore,
      useThemeStore,
      useLocationStore,
      useNotificationStore,
      useFilterStore,
    ];
    const unsubs = stores.map((store) =>
      store.persist?.onFinishHydration?.(() => {
        if (areAllStoresHydrated()) {
          setHydrated(true);
        }
      })
    );
    return () => {
      unsubs.forEach((u) => u?.());
    };
  }, []);

  if ((!hydrated && !areAllStoresHydrated()) || !isAuthInitialized) {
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
