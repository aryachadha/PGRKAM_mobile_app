import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../../src/theme';
import {
  ForgotPasswordScreen,
  LoginScreen,
  RegisterScreen,
  VerifyEmailScreen,
} from '../../src/features/auth';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }),
  useLocalSearchParams: () => ({ email: 'candidate@pgrkam.in' }),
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

describe('Phase 2 Auth Screens', () => {
  afterEach(() => {
    while (queryClients.length) {
      queryClients.pop().clear();
    }
  });
  it('validates LoginScreen form inputs before submitting', async () => {
    const { getByText } = await renderScreen(<LoginScreen />);
    await fireEvent.press(getByText('Sign In'));
    await waitFor(() => {
      expect(getByText('Email is required')).toBeTruthy();
      expect(getByText('Password must be at least 6 characters')).toBeTruthy();
    });
  });

  it('renders RegisterScreen with Candidate and Employer role chips and validates inputs', async () => {
    const { getByText, getByRole } = await renderScreen(<RegisterScreen />);
    expect(getByText('Candidate (Job Seeker)')).toBeTruthy();
    expect(getByText('Employer (Recruiter)')).toBeTruthy();

    await fireEvent.press(getByText('Employer (Recruiter)'));
    await fireEvent.press(getByRole('button', { name: 'Create Account' }));

    await waitFor(() => {
      expect(getByText('Full name must be at least 2 characters')).toBeTruthy();
      expect(getByText('Email is required')).toBeTruthy();
    });
  });

  it('renders ForgotPasswordScreen and VerifyEmailScreen', async () => {
    const { getByText: getForgotText } = await renderScreen(<ForgotPasswordScreen />);
    expect(getForgotText('Reset Password')).toBeTruthy();
    await fireEvent.press(getForgotText('Send Reset Link'));
    await waitFor(() => {
      expect(getForgotText('Email is required')).toBeTruthy();
    });

    const { getByText: getVerifyText } = await renderScreen(<VerifyEmailScreen />);
    expect(getVerifyText('Verify Your Email Address')).toBeTruthy();
    expect(getVerifyText('Resend Verification Email')).toBeTruthy();
  });
});
