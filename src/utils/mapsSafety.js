import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Resolves the configured Android Google Maps API key (if supplied via EAS / env / app.json).
 */
export function getAndroidGoogleMapsApiKey() {
  const manifestKey = Constants?.expoConfig?.android?.config?.googleMaps?.apiKey;
  const envKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  const key = manifestKey || envKey || '';
  if (!key || key.includes('your-') || key.includes('YOUR_')) {
    return '';
  }
  return String(key).trim();
}

/**
 * Returns true only when native MapView can safely mount without crashing:
 * - Never on web
 * - On iOS (uses Apple Maps when provider="google" is not forced)
 * - On Android ONLY inside Expo Go OR when a valid Google Maps API key is configured
 */
export function canUseNativeGoogleMaps() {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'ios') return true;
  if (Platform.OS === 'android') {
    if (Constants?.appOwnership === 'expo') return true;
    return Boolean(getAndroidGoogleMapsApiKey());
  }
  return false;
}

/**
 * Lazily requires react-native-maps only when safe to avoid initializing Maps SDK
 * in standalone Android APKs without a Google Maps API key.
 */
export function loadNativeMapComponents() {
  if (!canUseNativeGoogleMaps()) return null;
  try {
    const maps = require('react-native-maps');
    const MapView = maps?.default || maps;
    if (!MapView) return null;
    return {
      MapView,
      Marker: maps.Marker || null,
      Circle: maps.Circle || null,
    };
  } catch {
    return null;
  }
}
