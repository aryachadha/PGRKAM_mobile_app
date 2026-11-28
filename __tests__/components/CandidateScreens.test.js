import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../../src/theme';
import { CandidateHomeScreen } from '../../src/features/candidate/CandidateHomeScreen';
import { ExploreJobsScreen } from '../../src/features/jobs/ExploreJobsScreen';
import { SavedAndApplicationsScreen } from '../../src/features/candidate/SavedAndApplicationsScreen';
import { resetLocalMemoryCacheForTests } from '../../src/database/sqliteClient';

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

const renderWithProviders = (ui) => {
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

describe('Phase 3 Candidate Experience Screens', () => {
  beforeEach(() => {
    resetLocalMemoryCacheForTests();
  });

  afterEach(() => {
    while (queryClients.length) {
      queryClients.pop().clear();
    }
  });

  it('renders CandidateHomeScreen with sections and demo catalog notice', async () => {
    const { getByText } = await renderWithProviders(<CandidateHomeScreen />);
    await waitFor(() => {
      expect(getByText('Recommended For You')).toBeTruthy();
      expect(getByText('Skill Development Programs')).toBeTruthy();
      expect(getByText('Foreign Counselling Initiatives')).toBeTruthy();
      expect(getByText('Demo Catalog')).toBeTruthy();
    });
  });

  it('renders ExploreJobsScreen and filters by search text', async () => {
    const { getByPlaceholderText, getByText, queryByText } = await renderWithProviders(
      <ExploreJobsScreen />
    );

    await waitFor(() => {
      expect(getByText('React Native Mobile Developer')).toBeTruthy();
      expect(getByText('Solar PV Field Technician')).toBeTruthy();
    });

    await fireEvent.changeText(getByPlaceholderText('Search title, company, skills...'), 'Solar');

    await waitFor(() => {
      expect(getByText('Solar PV Field Technician')).toBeTruthy();
      expect(queryByText('React Native Mobile Developer')).toBeNull();
    });
  });

  it('renders SavedAndApplicationsScreen and switches segmented tabs', async () => {
    const { getByText } = await renderWithProviders(<SavedAndApplicationsScreen />);

    await waitFor(() => {
      expect(getByText('No saved jobs yet')).toBeTruthy();
    });

    await fireEvent.press(getByText('Applications (0)'));
    expect(getByText('No applications submitted')).toBeTruthy();

    await fireEvent.press(getByText('Recently Viewed (0)'));
    expect(getByText('No recently viewed items')).toBeTruthy();
  });
});
