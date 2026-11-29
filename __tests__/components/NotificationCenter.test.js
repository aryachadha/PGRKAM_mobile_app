import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/theme';
import { NotificationCenterModal } from '../../src/features/notifications/NotificationCenterModal';
import { useNotificationStore } from '../../src/store/notificationStore';
import { DEMO_OPPORTUNITIES } from '../../src/constants/demoCatalog';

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

describe('Phase 7 NotificationCenterModal', () => {
  beforeEach(() => {
    useNotificationStore.getState().clearInbox();
    mockPush.mockClear();
  });

  it('dispatches nearby alert and deep-links to job detail when tapped', async () => {
    const onClose = jest.fn();
    const opps = [{ ...DEMO_OPPORTUNITIES[0], distanceKm: 2.1, matchPercentage: 92 }];

    const { getByText } = await render(
      <ThemeProvider>
        <NotificationCenterModal visible onClose={onClose} opportunities={opps} savedIds={[]} />
      </ThemeProvider>
    );

    await fireEvent.press(getByText('Check Nearby Alerts'));

    await waitFor(() => {
      expect(getByText('Nearby Job: React Native Mobile Developer')).toBeTruthy();
    });

    await fireEvent.press(getByText('Nearby Job: React Native Mobile Developer'));
    expect(onClose).toHaveBeenCalled();
    expect(mockPush).toHaveBeenCalledWith('/(candidate)/job/demo-job-1');
  });

  it('allows configuring notification radius, quiet hours, and weight presets', async () => {
    const { getByText } = await render(
      <ThemeProvider>
        <NotificationCenterModal visible onClose={jest.fn()} opportunities={[]} />
      </ThemeProvider>
    );

    await fireEvent.press(getByText('Preferences & Weights'));
    await fireEvent.press(getByText('50 km'));
    await fireEvent.press(getByText('Skills First (55%)'));

    const state = useNotificationStore.getState();
    expect(state.radiusKm).toBe(50);
    expect(state.recommendationWeights.skill).toBe(0.55);
  });
});
