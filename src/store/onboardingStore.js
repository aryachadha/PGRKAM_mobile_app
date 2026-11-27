import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { USER_ROLES, PUNJAB_HUBS } from '../constants';

/**
 * Persisted onboarding, active role preview, and default Punjab hub selection
 */
export const useOnboardingStore = create(
  persist(
    (set) => ({
      hasCompletedOnboarding: false,
      selectedRole: USER_ROLES.CANDIDATE,
      selectedHub: PUNJAB_HUBS[0],
      completeOnboarding: (role) =>
        set((state) => ({
          hasCompletedOnboarding: true,
          selectedRole: role || state.selectedRole,
        })),
      setSelectedRole: (selectedRole) => set({ selectedRole }),
      setSelectedHub: (selectedHub) => set({ selectedHub }),
      resetOnboarding: () =>
        set({
          hasCompletedOnboarding: false,
          selectedRole: USER_ROLES.CANDIDATE,
        }),
    }),
    {
      name: 'geocareer-onboarding-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
