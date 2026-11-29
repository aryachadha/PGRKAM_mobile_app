import * as Location from 'expo-location';
import { PUNJAB_HUBS } from '../constants';
import { supabase, isSupabaseConfigured } from './supabaseClient';

export const EXTENDED_PUNJAB_CITIES = [
  ...PUNJAB_HUBS,
  { name: 'Bathinda', district: 'Bathinda', latitude: 30.211, longitude: 74.9455 },
  { name: 'Pathankot', district: 'Pathankot', latitude: 32.2643, longitude: 75.6421 },
  { name: 'Hoshiarpur', district: 'Hoshiarpur', latitude: 31.5143, longitude: 75.9115 },
  { name: 'Moga', district: 'Moga', latitude: 30.823, longitude: 75.1734 },
  { name: 'Sangrur', district: 'Sangrur', latitude: 30.2458, longitude: 75.8421 },
  { name: 'Rupnagar (Ropar)', district: 'Rupnagar', latitude: 30.9664, longitude: 76.5331 },
  { name: 'Phagwara', district: 'Kapurthala', latitude: 31.224, longitude: 75.7708 },
  { name: 'Batala', district: 'Gurdaspur', latitude: 31.8185, longitude: 75.2028 },
];

export function searchPunjabCities(query = '') {
  const q = query.trim().toLowerCase();
  if (!q) return EXTENDED_PUNJAB_CITIES;
  return EXTENDED_PUNJAB_CITIES.filter(
    (c) => c.name.toLowerCase().includes(q) || c.district.toLowerCase().includes(q)
  );
}

/**
 * Request foreground location permission and fetch balanced-accuracy GPS fix + reverse geocode.
 * Does not poll continuously in background.
 */
export async function requestAndFetchCurrentLocation() {
  if (typeof Location.hasServicesEnabledAsync === 'function') {
    const servicesEnabled = await Location.hasServicesEnabledAsync().catch(() => true);
    if (!servicesEnabled) {
      return {
        granted: false,
        status: 'services_disabled',
        error:
          'Device GPS location services are turned off. Enable Location Services or pick a Punjab hub manually.',
      };
    }
  }

  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    return {
      granted: false,
      status: permission.status || 'denied',
      canOpenSettings: permission.canAskAgain === false,
      error: 'Location permission was denied. You can still select any Punjab city manually.',
    };
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const { latitude, longitude } = position.coords;
  let cityLabel = 'Current GPS Location';
  let regionLabel = 'Punjab';

  try {
    const places = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (places?.length) {
      const place = places[0];
      const parts = [place.subregion || place.district || place.street, place.city].filter(Boolean);
      if (parts.length > 0) {
        cityLabel = Array.from(new Set(parts)).join(', ');
      }
      if (place.region) {
        regionLabel = place.region;
      }
    }
  } catch {
    // Reverse geocoding can fail offline; coordinates remain valid
  }

  return {
    granted: true,
    status: 'granted',
    latitude,
    longitude,
    cityLabel,
    regionLabel,
  };
}

/**
 * Persists coarse availability or opt-in location history only when explicit consent is enabled.
 */
export async function syncConsentScopedLocation({
  userId,
  locationConsent,
  latitude,
  longitude,
  cityLabel,
  source = 'manual',
}) {
  if (!userId || !isSupabaseConfigured || !supabase) return;

  // Update explicit consent flag on candidate_profiles & coarse candidate_availability
  await supabase
    .from('candidate_profiles')
    .update({
      location_consent: Boolean(locationConsent),
      city: cityLabel,
      latitude: locationConsent ? latitude : null,
      longitude: locationConsent ? longitude : null,
    })
    .eq('id', userId);

  await supabase.from('candidate_availability').upsert({
    candidate_id: userId,
    consent_granted: Boolean(locationConsent),
    coarse_city: cityLabel,
    coarse_latitude: locationConsent ? Number(latitude.toFixed(2)) : null,
    coarse_longitude: locationConsent ? Number(longitude.toFixed(2)) : null,
  });

  if (locationConsent) {
    await supabase.from('location_history').insert({
      user_id: userId,
      city: cityLabel,
      latitude: Number(latitude.toFixed(3)),
      longitude: Number(longitude.toFixed(3)),
      source,
    });
  }
}
