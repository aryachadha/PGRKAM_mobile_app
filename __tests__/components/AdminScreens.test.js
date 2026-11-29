import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../../src/theme';
import { AdminDashboardScreen } from '../../src/features/admin/AdminDashboardScreen';
import { AdminVerificationsScreen } from '../../src/features/admin/AdminVerificationsScreen';
import { AdminModerationScreen } from '../../src/features/admin/AdminModerationScreen';
import { AdminAnalyticsScreen } from '../../src/features/admin/AdminAnalyticsScreen';
import * as adminService from '../../src/services/adminService';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    back: jest.fn(),
  }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaProvider: ({ children }) => children,
}));

const queryClients = [];

const renderScreen = (ui) => {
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

describe('Phase 9 Admin Panel Screens', () => {
  beforeEach(() => {
    adminService.resetAdminDemoStateForTests();
    mockPush.mockClear();
  });

  afterEach(() => {
    while (queryClients.length) {
      const qc = queryClients.pop();
      qc.clear();
    }
    jest.restoreAllMocks();
  });

  it('renders AdminDashboardScreen KPIs and navigates to moderation queue', async () => {
    const { getByText } = await renderScreen(<AdminDashboardScreen />);

    await waitFor(() => {
      expect(getByText('Registered Candidates')).toBeTruthy();
    });

    expect(getByText('Recent Governance Audit Trail')).toBeTruthy();
    await fireEvent.press(getByText('Moderate Listings'));
    expect(mockPush).toHaveBeenCalledWith('/(admin)/moderation');
  });

  it('approves a pending employer in AdminVerificationsScreen modal', async () => {
    const { getByText, getAllByText, getByPlaceholderText, queryByText } = await renderScreen(
      <AdminVerificationsScreen />
    );

    await waitFor(() => {
      expect(getByText('Sutlej Green Energy & Solar Works')).toBeTruthy();
    });

    await fireEvent.press(getByText('Pending'));
    await waitFor(() => {
      expect(getByText('Sutlej Green Energy & Solar Works')).toBeTruthy();
    });
    const approveButtons = getAllByText('Approve');
    await fireEvent.press(approveButtons[0]);

    await waitFor(() => {
      expect(getByText('Approve Employer Verification')).toBeTruthy();
    });

    await fireEvent.changeText(
      getByPlaceholderText('e.g., GST & Udyam registration verified'),
      'Verified GST certificate'
    );
    await fireEvent.press(getByText('Confirm Approval'));

    await waitFor(() => {
      expect(queryByText('Sutlej Green Energy & Solar Works')).toBeNull();
    });
  });

  it('toggles listing visibility and publishes a PGRKAM program in AdminModerationScreen', async () => {
    const { getByText, getAllByText, getByPlaceholderText } = await renderScreen(
      <AdminModerationScreen />
    );

    await waitFor(() => {
      expect(getByText('Listing Moderation')).toBeTruthy();
    });

    const suspendButtons = getAllByText('Suspend Listing');
    await fireEvent.press(suspendButtons[0]);

    await waitFor(() => {
      expect(getByText('Reactivate Listing')).toBeTruthy();
    });

    await fireEvent.press(getByText('New Program'));
    await fireEvent.changeText(
      getByPlaceholderText('e.g., Punjab EV Diagnostics Certification'),
      'Punjab Solar Install Workshop'
    );
    await fireEvent.changeText(
      getByPlaceholderText('Describe eligibility, duration, and benefits'),
      'Practical rooftop solar training workshop in Mohali.'
    );
    await fireEvent.press(getByText('Publish Program'));

    await waitFor(() => {
      expect(getByText('Punjab Solar Install Workshop')).toBeTruthy();
    });
  });

  it('renders Mission Analytics charts and supports ErrorState retry', async () => {
    const overviewData = await adminService.fetchAdminOverview();
    jest
      .spyOn(adminService, 'fetchAdminOverview')
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce(overviewData);

    const { getByText } = await renderScreen(<AdminAnalyticsScreen />);

    await waitFor(() => {
      expect(getByText('Unable to load mission analytics')).toBeTruthy();
    });

    await fireEvent.press(getByText('Try Again'));

    await waitFor(() => {
      expect(getByText('Opportunities by Category')).toBeTruthy();
    });
    expect(getByText('Punjab District Opportunity Reach')).toBeTruthy();
  });
});
