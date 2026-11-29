import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/theme';
import {
  ARJobMarker,
  AppButton,
  AppInput,
  BottomNavigation,
  CandidateCard,
  EmptyState,
  ErrorState,
  JobCard,
  StatusBadge,
} from '../../src/components';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaProvider: ({ children }) => children,
}));

const renderWithTheme = (ui) => render(<ThemeProvider>{ui}</ThemeProvider>);

describe('Design System Reusable Components', () => {
  it('renders AppButton and handles press events', async () => {
    const onPress = jest.fn();
    const { getByText } = await renderWithTheme(<AppButton title="Continue" onPress={onPress} />);
    await fireEvent.press(getByText('Continue'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders AppInput with label and error feedback', async () => {
    const { getByText, getByPlaceholderText } = await renderWithTheme(
      <AppInput label="Email" placeholder="Enter email" error="Email is required" />
    );
    expect(getByText('Email')).toBeTruthy();
    expect(getByPlaceholderText('Enter email')).toBeTruthy();
    expect(getByText('Email is required')).toBeTruthy();
  });

  it('renders JobCard with sample tag, salary, and bookmark toggle', async () => {
    const onToggleSave = jest.fn();
    const { getByText, getByLabelText } = await renderWithTheme(
      <JobCard
        title="React Native Developer"
        company="Mohali IT Hub"
        salary="₹40K/mo"
        location="Mohali"
        distance="1.5 km"
        skills={['JavaScript', 'Expo']}
        isSample
        onToggleSave={onToggleSave}
      />
    );
    expect(getByText('React Native Developer')).toBeTruthy();
    expect(getByText('Sample Data')).toBeTruthy();
    await fireEvent.press(getByLabelText('Save job'));
    expect(onToggleSave).toHaveBeenCalledTimes(1);
  });

  it('renders CandidateCard, ARJobMarker, StatusBadge, EmptyState, and ErrorState', async () => {
    const onRetry = jest.fn();
    const { getByText } = await renderWithTheme(
      <>
        <StatusBadge label="Verified" tone="success" />
        <CandidateCard
          displayName="Harpreet S."
          headline="Field Technician"
          matchPercentage={88}
          skills={['Electrical']}
        />
        <ARJobMarker
          title="Solar Installer"
          company="Punjab Green Grid"
          distance="600 m"
          bearingHint="N • 12°"
        />
        <EmptyState title="No jobs yet" />
        <ErrorState title="Network error" onRetry={onRetry} />
      </>
    );

    expect(getByText('Verified')).toBeTruthy();
    expect(getByText('Harpreet S.')).toBeTruthy();
    expect(getByText('Solar Installer')).toBeTruthy();
    expect(getByText('No jobs yet')).toBeTruthy();
    await fireEvent.press(getByText('Try Again'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('supports BottomNavigation with Expo Router SDK 58 emitter + navigateToTab and legacy navigation props', async () => {
    const mockEmit = jest.fn(() => ({ defaultPrevented: false }));
    const mockNavigateToTab = jest.fn();
    const state = {
      index: 0,
      routes: [
        { key: 'home-key', name: 'home' },
        { key: 'explore-key', name: 'explore' },
        { key: 'hidden-key', name: 'job/[id]' },
      ],
    };
    const descriptors = {
      'home-key': { options: { title: 'Home', tabBarIconName: 'home-outline' } },
      'explore-key': { options: { title: 'Explore', tabBarIconName: 'compass-outline' } },
      'hidden-key': { options: { href: null } },
    };

    const { getByText, queryByText } = await renderWithTheme(
      <BottomNavigation
        state={state}
        descriptors={descriptors}
        emitter={{ emit: mockEmit }}
        navigateToTab={mockNavigateToTab}
      />
    );

    expect(queryByText('job/[id]')).toBeNull();
    await fireEvent.press(getByText('Explore'));
    expect(mockEmit).toHaveBeenCalledWith({
      type: 'tabPress',
      target: 'explore-key',
      canPreventDefault: true,
    });
    expect(mockNavigateToTab).toHaveBeenCalledWith('explore-key');

    const legacyNav = {
      emit: jest.fn(() => ({ defaultPrevented: false })),
      navigate: jest.fn(),
    };
    const legacyScreen = await renderWithTheme(
      <BottomNavigation state={state} descriptors={descriptors} navigation={legacyNav} />
    );
    await fireEvent.press(legacyScreen.getByText('Explore'));
    expect(legacyNav.emit).toHaveBeenCalled();
    expect(legacyNav.navigate).toHaveBeenCalledWith('explore', undefined);
  });
});
