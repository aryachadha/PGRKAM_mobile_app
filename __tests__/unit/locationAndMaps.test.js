import * as Location from 'expo-location';
import { useLocationStore } from '../../src/store/locationStore';
import {
  requestAndFetchCurrentLocation,
  searchPunjabCities,
} from '../../src/services/locationService';

describe('Phase 4 Location Store & GPS Service', () => {
  beforeEach(() => {
    useLocationStore.setState({
      mode: 'manual',
      latitude: 30.7333,
      longitude: 76.7794,
      cityLabel: 'Chandigarh',
      regionLabel: 'UT / Tricity',
      searchRadiusKm: 25,
      permissionStatus: 'undetermined',
      locationConsent: false,
    });
    jest.clearAllMocks();
  });

  it('requests foreground GPS permission and reverse geocodes current location', async () => {
    const res = await requestAndFetchCurrentLocation();
    expect(res.granted).toBe(true);
    expect(res.latitude).toBe(30.7333);
    expect(res.longitude).toBe(76.7794);
    expect(res.cityLabel).toBe('Sector 17, Chandigarh');
  });

  it('handles denied location permission gracefully', async () => {
    Location.requestForegroundPermissionsAsync.mockResolvedValueOnce({ status: 'denied' });
    const res = await requestAndFetchCurrentLocation();
    expect(res.granted).toBe(false);
    expect(res.status).toBe('denied');
    expect(res.error).toMatch(/denied/i);
  });

  it('searches Punjab cities and persists manual hub, radius, and consent in Zustand store', () => {
    const matches = searchPunjabCities('Amrit');
    expect(matches).toHaveLength(1);
    expect(matches[0].name).toBe('Amritsar');

    useLocationStore.getState().setManualHub(matches[0]);
    useLocationStore.getState().setSearchRadiusKm(50);
    useLocationStore.getState().setLocationConsent(true);

    const state = useLocationStore.getState();
    expect(state.mode).toBe('manual');
    expect(state.cityLabel).toBe('Amritsar');
    expect(state.searchRadiusKm).toBe(50);
    expect(state.locationConsent).toBe(true);
  });
});
