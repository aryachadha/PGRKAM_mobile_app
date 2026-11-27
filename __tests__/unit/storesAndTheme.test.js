import { LIGHT_COLORS, DARK_COLORS } from '../../src/theme/colors';
import { useThemeStore } from '../../src/store/themeStore';
import { useOnboardingStore } from '../../src/store/onboardingStore';
import { USER_ROLES } from '../../src/constants';
import { getHomeRouteForRole } from '../../src/navigation/routes';
import { formatDistance, formatSalaryRange } from '../../src/utils/formatters';

describe('Theme Tokens & Formatters', () => {
  it('exposes matching primary palette across light and dark themes', () => {
    expect(LIGHT_COLORS.mode).toBe('light');
    expect(DARK_COLORS.mode).toBe('dark');
    expect(LIGHT_COLORS.primary).toBe('#5146E5');
    expect(LIGHT_COLORS.accent).toBe('#14B8A6');
    expect(LIGHT_COLORS.gradients.primary).toEqual(['#5146E5', '#7767F5']);
  });

  it('formats INR salary ranges and metric distances accurately', () => {
    expect(formatSalaryRange(35000, 55000)).toBe('₹35K - ₹55K/mo');
    expect(formatSalaryRange(300000, 500000, 'yr')).toBe('₹3L - ₹5L/yr');
    expect(formatDistance(0.45)).toBe('450 m');
    expect(formatDistance(3.24)).toBe('3.2 km');
  });
});

describe('Zustand Foundation Stores & Role Routing', () => {
  beforeEach(() => {
    useThemeStore.setState({ themePreference: 'light' });
    useOnboardingStore.setState({
      hasCompletedOnboarding: false,
      selectedRole: USER_ROLES.CANDIDATE,
    });
  });

  it('toggles between light and dark theme preferences', () => {
    expect(useThemeStore.getState().themePreference).toBe('light');
    useThemeStore.getState().toggleTheme();
    expect(useThemeStore.getState().themePreference).toBe('dark');
    useThemeStore.getState().toggleTheme();
    expect(useThemeStore.getState().themePreference).toBe('light');
  });

  it('persists onboarding completion and resolves role-aware routes', () => {
    useOnboardingStore.getState().completeOnboarding(USER_ROLES.EMPLOYER);
    expect(useOnboardingStore.getState().hasCompletedOnboarding).toBe(true);
    expect(useOnboardingStore.getState().selectedRole).toBe(USER_ROLES.EMPLOYER);
    expect(getHomeRouteForRole(USER_ROLES.CANDIDATE)).toBe('/(candidate)/home');
    expect(getHomeRouteForRole(USER_ROLES.EMPLOYER)).toBe('/(employer)/dashboard');
    expect(getHomeRouteForRole(USER_ROLES.ADMIN)).toBe('/(admin)/dashboard');
  });
});
