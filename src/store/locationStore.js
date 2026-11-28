import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PUNJAB_HUBS } from '../constants';

const DEFAULT_HUB = PUNJAB_HUBS[0];

/**
 * Persisted candidate location state: supports GPS coordinates, manual Punjab city overrides,
 * configurable search radius, and explicit location-sharing consent.
 */
export const useLocationStore = create(
  persist(
    (set) => ({
      mode: 'manual', // 'gps' | 'manual'
      latitude: DEFAULT_HUB.latitude,
      longitude: DEFAULT_HUB.longitude,
      cityLabel: DEFAULT_HUB.name,
      regionLabel: DEFAULT_HUB.district,
      searchRadiusKm: 25, // null = All Punjab
      permissionStatus: 'undetermined', // 'undetermined' | 'granted' | 'denied'
      locationConsent: false,
      lastUpdatedAt: null,

      setGpsLocation: ({ latitude, longitude, cityLabel, regionLabel }) =>
        set({
          mode: 'gps',
          latitude,
          longitude,
          cityLabel: cityLabel || 'Current GPS Location',
          regionLabel: regionLabel || 'Punjab',
          permissionStatus: 'granted',
          lastUpdatedAt: new Date().toISOString(),
        }),

      setManualHub: (hub) =>
        set({
          mode: 'manual',
          latitude: hub.latitude,
          longitude: hub.longitude,
          cityLabel: hub.name,
          regionLabel: hub.district || 'Punjab',
          lastUpdatedAt: new Date().toISOString(),
        }),

      setSearchRadiusKm: (searchRadiusKm) => set({ searchRadiusKm }),
      setPermissionStatus: (permissionStatus) => set({ permissionStatus }),
      setLocationConsent: (locationConsent) => set({ locationConsent }),
    }),
    {
      name: 'geocareer-location-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
