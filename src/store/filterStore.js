import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Persisted Candidate Explore search filter preferences (`AsyncStorage` JSON).
 */
export const useFilterStore = create(
  persist(
    (set) => ({
      category: 'all',
      sortBy: 'relevance',
      minSalary: null,
      maxExperience: null,
      employmentType: 'all',
      education: 'all',
      viewMode: 'list',
      setFilterField: (key, value) => set({ [key]: value }),
      resetFilters: () =>
        set({
          category: 'all',
          sortBy: 'relevance',
          minSalary: null,
          maxExperience: null,
          employmentType: 'all',
          education: 'all',
        }),
    }),
    {
      name: 'geocareer-filter-preferences',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
