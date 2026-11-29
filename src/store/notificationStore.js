import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const DEFAULT_RECOMMENDATION_WEIGHTS = {
  skill: 0.4,
  location: 0.2,
  experience: 0.15,
  education: 0.1,
  salary: 0.1,
  category: 0.05,
};

export const ALL_NOTIFICATION_CATEGORIES = [
  'job',
  'gig',
  'skill',
  'counselling',
  'application',
  'employer',
  'reminder',
];

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Persisted notification preferences, local notification inbox, daily dedupe tracker,
 * and configurable baseline recommendation weights.
 */
export const useNotificationStore = create(
  persist(
    (set, get) => ({
      enabledCategories: ALL_NOTIFICATION_CATEGORIES,
      preferredJobCategories: ['job', 'gig', 'skill', 'counselling'],
      maxDailyFrequency: 5,
      radiusKm: 15,
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
      permissionStatus: 'undetermined', // 'undetermined' | 'granted' | 'denied'
      pushToken: null,
      inbox: [],
      dispatchedToday: { date: todayKey(), keys: [] },
      recommendationWeights: DEFAULT_RECOMMENDATION_WEIGHTS,

      // Non-persisted runtime context to suppress redundant alerts for active screen
      activeScreen: { route: null, entityId: null },

      setActiveScreen: (route, entityId = null) => set({ activeScreen: { route, entityId } }),

      toggleCategory: (category) =>
        set((state) => {
          const exists = state.enabledCategories.includes(category);
          const next = exists
            ? state.enabledCategories.filter((c) => c !== category)
            : [...state.enabledCategories, category];
          return { enabledCategories: next };
        }),

      togglePreferredJobCategory: (category) =>
        set((state) => {
          const exists = state.preferredJobCategories.includes(category);
          const next = exists
            ? state.preferredJobCategories.filter((c) => c !== category)
            : [...state.preferredJobCategories, category];
          return {
            preferredJobCategories: next.length > 0 ? next : ['job'],
          };
        }),

      updatePreferences: (patch) => set((state) => ({ ...state, ...patch })),

      setRecommendationWeights: (weights) =>
        set({ recommendationWeights: { ...DEFAULT_RECOMMENDATION_WEIGHTS, ...weights } }),

      setPermissionStatus: (permissionStatus, pushToken = null) =>
        set((state) => ({
          permissionStatus,
          pushToken: pushToken || state.pushToken,
        })),

      recordNotification: (item, dedupeKey) =>
        set((state) => {
          const today = todayKey();
          const currentKeys =
            state.dispatchedToday?.date === today ? state.dispatchedToday.keys : [];
          const nextKeys = dedupeKey
            ? Array.from(new Set([...currentKeys, dedupeKey]))
            : currentKeys;

          return {
            inbox: [item, ...state.inbox].slice(0, 40),
            dispatchedToday: { date: today, keys: nextKeys },
          };
        }),

      markAsRead: (id) =>
        set((state) => ({
          inbox: state.inbox.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
        })),

      markAllRead: () =>
        set((state) => ({
          inbox: state.inbox.map((n) => ({ ...n, is_read: true })),
        })),

      clearInbox: () => set({ inbox: [], dispatchedToday: { date: todayKey(), keys: [] } }),

      hasDispatchedKeyToday: (dedupeKey) => {
        const state = get();
        const today = todayKey();
        if (state.dispatchedToday?.date !== today) return false;
        return state.dispatchedToday.keys.includes(dedupeKey);
      },

      getDispatchedCountToday: () => {
        const state = get();
        const today = todayKey();
        if (state.dispatchedToday?.date !== today) return 0;
        return state.dispatchedToday.keys.length;
      },
    }),
    {
      name: 'geocareer-notification-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        enabledCategories: state.enabledCategories,
        preferredJobCategories: state.preferredJobCategories,
        maxDailyFrequency: state.maxDailyFrequency,
        radiusKm: state.radiusKm,
        quietHoursStart: state.quietHoursStart,
        quietHoursEnd: state.quietHoursEnd,
        permissionStatus: state.permissionStatus,
        pushToken: state.pushToken,
        inbox: state.inbox,
        dispatchedToday: state.dispatchedToday,
        recommendationWeights: state.recommendationWeights,
      }),
    }
  )
);
