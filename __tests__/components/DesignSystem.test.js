import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/theme';
import {
  ARJobMarker,
  AppButton,
  AppInput,
  CandidateCard,
  EmptyState,
  ErrorState,
  JobCard,
  StatusBadge,
} from '../../src/components';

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
});
