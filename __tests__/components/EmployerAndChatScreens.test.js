import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../../src/theme';
import { EmployerDashboardScreen } from '../../src/features/employer/EmployerDashboardScreen';
import { EmployerJobsScreen } from '../../src/features/employer/EmployerJobsScreen';
import { DiscoverCandidatesScreen } from '../../src/features/employer/DiscoverCandidatesScreen';
import { ChatScreen } from '../../src/features/messaging/ChatScreen';
import * as chatService from '../../src/services/chatService';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }),
  useLocalSearchParams: () => ({
    peerId: 'demo-cand-1',
    name: 'Simranpreet K.',
    jobId: 'demo-job-1',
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

describe('Phase 6 Employer & Real-Time Chat Screens', () => {
  afterEach(() => {
    while (queryClients.length) {
      queryClients.pop().clear();
    }
    jest.restoreAllMocks();
  });

  it('renders EmployerDashboardScreen KPIs and applicant actions', async () => {
    const { getByText } = await renderScreen(<EmployerDashboardScreen />);
    await waitFor(() => {
      expect(getByText('Active Jobs')).toBeTruthy();
      expect(getByText('Eligible Nearby')).toBeTruthy();
      expect(getByText('Simranpreet K.')).toBeTruthy();
    });
  });

  it('renders EmployerJobsScreen and opens Create Job modal', async () => {
    const { getByText } = await renderScreen(<EmployerJobsScreen />);
    await waitFor(() => {
      expect(getByText('React Native Mobile Developer')).toBeTruthy();
    });
    await fireEvent.press(getByText('New Job'));
    expect(getByText('Create Job Listing')).toBeTruthy();
  });

  it('renders DiscoverCandidatesScreen in List and Map modes', async () => {
    const { getByText } = await renderScreen(<DiscoverCandidatesScreen />);
    await waitFor(() => {
      expect(getByText('Simranpreet K.')).toBeTruthy();
    });
    await fireEvent.press(getByText('Map'));
    expect(getByText('List')).toBeTruthy();
  });

  it('renders ChatScreen with message lifecycle: failed -> tap to retry -> delivered', async () => {
    const spy = jest
      .spyOn(chatService, 'dispatchMessage')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        id: 'msg-retry-ok',
        sender_id: 'local-user',
        receiver_id: 'demo-cand-1',
        body: 'Hello Simranpreet!',
        delivery_status: 'delivered',
        created_at: new Date().toISOString(),
      });

    const { getByPlaceholderText, getByLabelText, getByText } = await renderScreen(<ChatScreen />);

    await waitFor(() => {
      expect(getByPlaceholderText('Write a message...')).toBeTruthy();
    });

    await fireEvent.changeText(getByPlaceholderText('Write a message...'), 'Hello Simranpreet!');
    await fireEvent.press(getByLabelText('Send message'));

    await waitFor(() => {
      expect(getByText('Failed • Tap to Retry')).toBeTruthy();
    });

    await fireEvent.press(getByText('Failed • Tap to Retry'));
    await waitFor(() => {
      expect(spy).toHaveBeenCalledTimes(2);
      expect(getByText('Delivered')).toBeTruthy();
    });
  });

  it('shows ErrorState retry when ChatScreen initial load fails', async () => {
    jest
      .spyOn(chatService, 'fetchMessagesThread')
      .mockRejectedValueOnce(new Error('Thread timeout'))
      .mockResolvedValueOnce([]);

    const { getByText, getByPlaceholderText } = await renderScreen(<ChatScreen />);

    await waitFor(() => {
      expect(getByText('Conversation unavailable')).toBeTruthy();
    });

    await fireEvent.press(getByText('Try Again'));
    await waitFor(() => {
      expect(getByPlaceholderText('Write a message...')).toBeTruthy();
    });
  });
});
