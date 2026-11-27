import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Persisted UI theme preference ('light' | 'dark' | 'system')
 */
export const useThemeStore = create(
  persist(
    (set, get) => ({
      themePreference: 'light',
      setThemePreference: (themePreference) => set({ themePreference }),
      toggleTheme: () => {
        const current = get().themePreference;
        const next = current === 'dark' ? 'light' : 'dark';
        set({ themePreference: next });
      },
    }),
    {
      name: 'geocareer-theme-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
