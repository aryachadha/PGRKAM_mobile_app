import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCameraPermissions } from 'expo-camera';
import { ThemeProvider } from '../../src/theme';
import { ARCameraScreen } from '../../src/features/ar/ARCameraScreen';
import { useLocationStore } from '../../src/store/locationStore';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }),
  useIsFocused: () => true,
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaProvider: ({ children }) => children,
}));

const queryClients = [];

const renderAR = (ui) => {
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

describe('Phase 5 ARCameraScreen', () => {
  beforeEach(() => {
    useLocationStore.setState({
      mode: 'gps',
      latitude: 30.7333,
      longitude: 76.7794,
      cityLabel: 'Sector 17, Chandigarh',
      permissionStatus: 'granted',
    });
    jest.clearAllMocks();
  });

  afterEach(() => {
    while (queryClients.length) {
      queryClients.pop().clear();
    }
  });

  it('handles denied and permanently revoked camera permission gracefully', async () => {
    useCameraPermissions.mockReturnValueOnce([
      { granted: false, status: 'denied', canAskAgain: false },
      jest.fn(async () => ({ granted: false, status: 'denied', canAskAgain: false })),
    ]);

    const { getByText } = await renderAR(<ARCameraScreen />);
    expect(getByText('Camera Access Needed for AR')).toBeTruthy();
    expect(getByText('Retry Camera & GPS Permission')).toBeTruthy();
    expect(getByText('Open Device Settings')).toBeTruthy();
    expect(getByText('Open Map Discovery Instead')).toBeTruthy();
  });

  it('renders live AR radar HUD, compass heading, and opens detail sheet on marker tap', async () => {
    const { getByText, getByLabelText } = await renderAR(<ARCameraScreen />);

    await waitFor(() => {
      expect(getByLabelText('Close AR camera')).toBeTruthy();
      expect(getByLabelText('Recenter AR radar')).toBeTruthy();
      expect(getByText(/0° N/)).toBeTruthy();
      expect(getByText(/in view/)).toBeTruthy();
    });

    // Rotate compass +180 degrees to face South/SW toward Chandigarh Industrial Area & Mohali
    const rightBtn = getByLabelText('Rotate compass right');
    for (let i = 0; i < 6; i += 1) {
      await fireEvent.press(rightBtn);
    }

    await waitFor(() => {
      expect(getByText('Solar PV Field Technician')).toBeTruthy();
    });

    await fireEvent.press(getByText('Solar PV Field Technician'));
    await waitFor(() => {
      expect(getByText('View Details')).toBeTruthy();
      expect(getByText('Apply Now')).toBeTruthy();
    });
  });
});
