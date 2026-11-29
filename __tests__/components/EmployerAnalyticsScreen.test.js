import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '../../src/theme';
import { EmployerAnalyticsScreen } from '../../src/features/employer/EmployerAnalyticsScreen';
import * as analyticsService from '../../src/services/analyticsService';
import * as mlService from '../../src/services/mlService';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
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

describe('Phase 8 Employer Analytics Screen', () => {
  afterEach(() => {
    while (queryClients.length) {
      const qc = queryClients.pop();
      qc.clear();
    }
    jest.restoreAllMocks();
  });

  it('renders conversion KPIs, hiring funnel, requested skills, and refreshes ML metrics', async () => {
    jest.spyOn(mlService, 'fetchMlEvaluationMetrics').mockResolvedValue({
      isLiveMlService: true,
      modelVersion: 'sklearn-logreg-hybrid-v1',
      k: 5,
      precisionAtK: 0.92,
      recallAtK: 0.86,
      ndcgAtK: 0.94,
      f1Score: 0.89,
      rocAuc: 0.96,
      sampleCount: 120,
      statusMessage: 'Connected to sklearn-logreg-hybrid-v1 (120 validation samples).',
    });

    const { getByText } = await renderScreen(<EmployerAnalyticsScreen />);

    await waitFor(() => {
      expect(getByText('Vacancy Conversion & Talent Funnel')).toBeTruthy();
    });

    expect(getByText('Hiring Pipeline Funnel')).toBeTruthy();
    expect(getByText('Most Requested Skills vs Supply')).toBeTruthy();
    expect(getByText('Regional Candidate Availability (Punjab)')).toBeTruthy();
    expect(getByText('PRECISION@5')).toBeTruthy();
    expect(getByText('92.0%')).toBeTruthy();

    await fireEvent.press(getByText('Refresh ML Evaluation Metrics'));
    expect(mlService.fetchMlEvaluationMetrics).toHaveBeenCalledWith({ k: 5 });
  });

  it('shows ErrorState retry UI if analytics fetch fails', async () => {
    jest
      .spyOn(analyticsService, 'fetchEmployerAnalytics')
      .mockRejectedValueOnce(new Error('Analytics service timeout'))
      .mockResolvedValueOnce({
        kpis: {
          activeJobsCount: 1,
          totalVacancies: 2,
          totalApplications: 1,
          conversionRate: 100,
          vacancyFillRate: 50,
          avgMatchScore: 88,
          nearbyTalentCount: 4,
        },
        funnel: [],
        topSkills: [],
        regionalTrends: [],
        mlEvaluation: {
          isLiveMlService: false,
          modelVersion: 'weighted-baseline-v1',
          statusMessage: 'Local baseline active.',
        },
      });

    const { getByText } = await renderScreen(<EmployerAnalyticsScreen />);

    await waitFor(() => {
      expect(getByText('Unable to load analytics')).toBeTruthy();
    });

    await fireEvent.press(getByText('Try Again'));

    await waitFor(() => {
      expect(getByText('Vacancy Conversion & Talent Funnel')).toBeTruthy();
    });
  });
});
