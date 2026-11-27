import React, { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { useOnboardingStore } from '../store/onboardingStore';
import { getHomeRouteForRole } from '../navigation/routes';
import { LoadingState } from '../components';

/**
 * Initial entry route: hydrates persisted onboarding & role state,
 * then redirects to onboarding or the user's role-aware workspace.
 */
export default function IndexRoute() {
  const hasCompletedOnboarding = useOnboardingStore((state) => state.hasCompletedOnboarding);
  const selectedRole = useOnboardingStore((state) => state.selectedRole);
  const [hydrated, setHydrated] = useState(useOnboardingStore.persist?.hasHydrated?.() ?? true);

  useEffect(() => {
    const unsub = useOnboardingStore.persist?.onFinishHydration?.(() => {
      setHydrated(true);
    });
    return () => unsub?.();
  }, []);

  if (!hydrated) {
    return <LoadingState message="Restoring your workspace..." />;
  }

  if (!hasCompletedOnboarding) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href={getHomeRouteForRole(selectedRole)} />;
}
