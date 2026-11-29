import * as Notifications from 'expo-notifications';
import { useNotificationStore } from '../../src/store/notificationStore';
import {
  dispatchLocalNotification,
  isWithinQuietHours,
  navigateFromNotificationData,
  requestNotificationPermissions,
  triggerNearbyOpportunityAlerts,
} from '../../src/services/notificationService';
import {
  buildInteractionAffinity,
  computePersonalizedRecommendation,
} from '../../src/services/recommendationService';
import { DEMO_OPPORTUNITIES } from '../../src/constants/demoCatalog';

describe('Phase 7 Notification Service, Quiet Hours, Dedupe & Deep-Linking', () => {
  beforeEach(() => {
    useNotificationStore.getState().clearInbox();
    useNotificationStore.getState().updatePreferences({
      enabledCategories: ['job', 'gig', 'skill', 'counselling', 'reminder'],
      maxDailyFrequency: 5,
      radiusKm: 25,
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
    });
    useNotificationStore.getState().setActiveScreen(null, null);
    jest.clearAllMocks();
  });

  it('evaluates overnight and daytime quiet hours accurately', () => {
    const lateNight = new Date('2026-11-29T23:30:00');
    const earlyMorning = new Date('2026-11-29T06:15:00');
    const afternoon = new Date('2026-11-29T14:00:00');

    expect(isWithinQuietHours(lateNight, '22:00', '07:00')).toBe(true);
    expect(isWithinQuietHours(earlyMorning, '22:00', '07:00')).toBe(true);
    expect(isWithinQuietHours(afternoon, '22:00', '07:00')).toBe(false);
  });

  it('requests notification permissions and handles denial gracefully', async () => {
    const ok = await requestNotificationPermissions();
    expect(ok.granted).toBe(true);

    Notifications.getPermissionsAsync.mockResolvedValueOnce({
      status: 'denied',
      canAskAgain: false,
    });
    Notifications.requestPermissionsAsync.mockResolvedValueOnce({
      status: 'denied',
      canAskAgain: false,
    });

    const denied = await requestNotificationPermissions();
    expect(denied.granted).toBe(false);
    expect(denied.canAskAgain).toBe(false);
  });

  it('suppresses alerts when user is already viewing target screen, during quiet hours, or on duplicate keys', async () => {
    // 1. Active screen suppression
    useNotificationStore.getState().setActiveScreen('job', 'demo-job-1');
    const suppressed = await dispatchLocalNotification({
      title: 'Nearby Job',
      body: 'Matches your skills',
      category: 'job',
      data: { jobId: 'demo-job-1' },
      dedupeKey: 'job:demo-job-1',
      now: new Date('2026-11-29T14:00:00'),
    });
    expect(suppressed.sent).toBe(false);
    expect(suppressed.reason).toBe('suppressed_active_screen');

    // 2. Quiet hours suppression
    useNotificationStore.getState().setActiveScreen(null, null);
    const quiet = await dispatchLocalNotification({
      title: 'Night Alert',
      body: 'Should wait',
      category: 'job',
      data: { jobId: 'demo-job-1' },
      dedupeKey: 'job:demo-job-1',
      now: new Date('2026-11-29T23:45:00'),
    });
    expect(quiet.sent).toBe(false);
    expect(quiet.reason).toBe('quiet_hours');

    // 3. Valid dispatch + duplicate rejection
    const sent = await dispatchLocalNotification({
      title: 'Nearby Job',
      body: 'React Native Developer',
      category: 'job',
      data: { jobId: 'demo-job-1' },
      dedupeKey: 'job:demo-job-1',
      now: new Date('2026-11-29T14:00:00'),
    });
    expect(sent.sent).toBe(true);

    const dup = await dispatchLocalNotification({
      title: 'Nearby Job',
      body: 'React Native Developer',
      category: 'job',
      data: { jobId: 'demo-job-1' },
      dedupeKey: 'job:demo-job-1',
      now: new Date('2026-11-29T14:05:00'),
    });
    expect(dup.sent).toBe(false);
    expect(dup.reason).toBe('duplicate_suppressed');
  });

  it('deep-links directly to job details or chat thread on notification tap', () => {
    const router = { push: jest.fn() };
    expect(navigateFromNotificationData({ jobId: 'demo-job-1' }, router)).toBe(true);
    expect(router.push).toHaveBeenCalledWith('/(candidate)/job/demo-job-1');

    expect(navigateFromNotificationData({ peerId: 'cand-9', peerName: 'Simran' }, router)).toBe(
      true
    );
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/chat/cand-9',
      params: { name: 'Simran', jobId: '' },
    });
  });

  it('triggers nearby opportunity and saved deadline reminders cleanly', async () => {
    const opportunities = DEMO_OPPORTUNITIES.slice(0, 2).map((o, idx) => ({
      ...o,
      distanceKm: idx + 1.5,
      matchPercentage: 90,
    }));

    const first = await triggerNearbyOpportunityAlerts({
      opportunities,
      savedIds: ['demo-job-1'],
      bypassQuietHours: true,
    });
    expect(first.sent).toBe(true);
    expect(first.item.category).toBe('reminder');
  });
});

describe('Phase 7 Explainable Recommendation Engine', () => {
  it('applies configurable weights and interaction history affinity', () => {
    const candidate = {
      skills: ['JavaScript', 'React Native'],
      experience_years: 2,
      education: 'B.Tech',
      expected_salary_min: 30000,
    };

    const affinity = buildInteractionAffinity(DEMO_OPPORTUNITIES, {
      savedIds: ['demo-job-1'],
      recentlyViewed: [DEMO_OPPORTUNITIES[0]],
    });

    const scored = computePersonalizedRecommendation({
      job: DEMO_OPPORTUNITIES[0],
      candidateProfile: candidate,
      distanceKm: 2.2,
      preferredCategories: ['job'],
      weights: {
        skill: 0.55,
        location: 0.15,
        experience: 0.12,
        education: 0.08,
        salary: 0.05,
        category: 0.05,
      },
      affinity,
    });

    expect(scored.modelVersion).toBe('weighted-baseline-v1');
    expect(scored.totalScore).toBeGreaterThan(75);
    expect(scored.locationRelevance).toBe('Very close (< 3 km)');
    expect(scored.reasons).toEqual(
      expect.arrayContaining(['Aligned with your saved & viewed activity'])
    );
  });
});
