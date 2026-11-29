import React from 'react';
import { Platform } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../../src/theme';
import { OpportunityMapView } from '../../src/features/maps/OpportunityMapView';
import { LocationSelectorSheet } from '../../src/features/maps/LocationSelectorSheet';
import { ExploreJobsScreen } from '../../src/features/jobs/ExploreJobsScreen';
import { useLocationStore } from '../../src/store/locationStore';
import { DEMO_OPPORTUNITIES } from '../../src/constants/demoCatalog';
import { enrichOpportunities } from '../../src/services/jobsService';
import { canUseNativeGoogleMaps, loadNativeMapComponents } from '../../src/utils/mapsSafety';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }),
  useLocalSearchParams: () => ({}),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaProvider: ({ children }) => children,
}));

const queryClients = [];

const renderWithTheme = (ui) => {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { gcTime: 0 } },
  });
  queryClients.push(qc);
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>{ui}</ThemeProvider>
    </QueryClientProvider>
  );
};

describe('Phase 4 Map & Location Selector Components', () => {
  afterEach(() => {
    while (queryClients.length) {
      queryClients.pop().clear();
    }
  });

  it('renders OpportunityMapView with pins and bottom preview card', async () => {
    const onSelectJob = jest.fn();
    const enriched = enrichOpportunities(DEMO_OPPORTUNITIES.slice(0, 2), {
      latitude: 30.7333,
      longitude: 76.7794,
    });

    const { getByText } = await renderWithTheme(
      <OpportunityMapView
        items={enriched}
        centerLat={30.7333}
        centerLng={76.7794}
        cityLabel="Chandigarh"
        radiusKm={25}
        savedIds={[]}
        onSelectJob={onSelectJob}
      />
    );

    expect(getByText('React Native Mobile Developer')).toBeTruthy();
    await fireEvent.press(getByText('View Details'));
    expect(onSelectJob).toHaveBeenCalledWith('demo-job-1');
  });

  it('switches ExploreJobsScreen between List and Map views', async () => {
    const { getByText, getByLabelText } = await renderWithTheme(<ExploreJobsScreen />);

    await waitFor(() => {
      expect(getByText('React Native Mobile Developer')).toBeTruthy();
    });

    await fireEvent.press(getByText('Map'));
    await waitFor(() => {
      expect(getByLabelText('Recenter map')).toBeTruthy();
      expect(getByText('View Details')).toBeTruthy();
    });
  });

  it('renders LocationSelectorSheet and switches radius and GPS mode', async () => {
    useLocationStore.setState({
      mode: 'manual',
      cityLabel: 'Chandigarh',
      searchRadiusKm: 25,
    });

    const { getByText } = await renderWithTheme(
      <LocationSelectorSheet visible onClose={jest.fn()} />
    );

    await fireEvent.press(getByText('10 km'));
    expect(useLocationStore.getState().searchRadiusKm).toBe(10);

    await fireEvent.press(getByText('Use Current GPS Location'));
    await waitFor(() => {
      expect(useLocationStore.getState().mode).toBe('gps');
      expect(useLocationStore.getState().cityLabel).toBe('Sector 17, Chandigarh');
    });
  });

  it('uses InteractiveMapFallback on standalone Android without Google Maps API key', async () => {
    const originalOs = Platform.OS;
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'android' });

    try {
      expect(canUseNativeGoogleMaps()).toBe(false);
      expect(loadNativeMapComponents()).toBeNull();

      const onSelectJob = jest.fn();
      const enriched = enrichOpportunities(DEMO_OPPORTUNITIES.slice(0, 2), {
        latitude: 30.7333,
        longitude: 76.7794,
      });

      const { getByLabelText, getByText } = await renderWithTheme(
        <OpportunityMapView
          items={enriched}
          centerLat={30.7333}
          centerLng={76.7794}
          cityLabel="Chandigarh"
          radiusKm={25}
          savedIds={[]}
          onSelectJob={onSelectJob}
        />
      );

      expect(getByLabelText('Interactive Punjab map')).toBeTruthy();
      expect(getByText('Punjab Opportunity Pins (2)')).toBeTruthy();
      await fireEvent.press(getByText('View Details'));
      expect(onSelectJob).toHaveBeenCalledWith('demo-job-1');
    } finally {
      Object.defineProperty(Platform, 'OS', { configurable: true, get: () => originalOs });
    }
  });
});
