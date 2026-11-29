import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { sanitizeText } from '../../src/features/auth/schemas';
import { normalizeAppError } from '../../src/utils/errorHandler';
import {
  clearOfflineSyncQueueForTests,
  enqueueOfflineSyncAction,
  getOfflineSyncQueue,
} from '../../src/services/syncQueueService';
import {
  resetEmployerDemoStateForTests,
  upsertEmployerJob,
  fetchEmployerJobs,
  updateEmployerApplicationStatus,
  fetchEmployerApplications,
} from '../../src/services/employerService';
import {
  resetAdminDemoStateForTests,
  reviewEmployerVerification,
  fetchEmployerVerifications,
} from '../../src/services/adminService';
import { useFilterStore } from '../../src/store/filterStore';
import { requestAndFetchCurrentLocation } from '../../src/services/locationService';

describe('Persistence, State Hydration, Sync Queue, Security & Native OS Hardening', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    await clearOfflineSyncQueueForTests();
    resetEmployerDemoStateForTests();
    resetAdminDemoStateForTests();
    useFilterStore.getState().resetFilters();
  });

  it('strips HTML angle brackets and control characters in sanitizeText', () => {
    expect(sanitizeText('  <script>alert(1)</script>Hello\u0007  ')).toBe(
      'scriptalert(1)/scriptHello'
    );
  });

  it('normalizes database, timeout, and network errors safely without leaking SQL internals', () => {
    expect(normalizeAppError({ code: '23505', message: 'duplicate key value' })).toBe(
      'This record already exists.'
    );
    expect(normalizeAppError({ code: '42501', message: 'permission denied for table jobs' })).toBe(
      'You do not have permission to perform this action.'
    );
    expect(normalizeAppError({ name: 'AbortError', message: 'Aborted' })).toContain('timed out');
    expect(normalizeAppError(new Error('Network request failed'))).toContain('offline');
  });

  it('persists employer jobs and application status transitions in AsyncStorage JSON', async () => {
    await upsertEmployerJob(null, {
      title: 'Edge AI Robotics Intern',
      description: 'Hands-on robotics internship in Mohali.',
      category: 'job',
      employment_type: 'internship',
      min_experience_years: 0,
      education_required: 'B.Tech',
      city: 'Mohali (SAS Nagar)',
      location_name: 'Phase 8B',
      skills: ['Python'],
    });
    await updateEmployerApplicationStatus('demo-app-1', 'shortlisted');

    const storedJobs = JSON.parse(await AsyncStorage.getItem('geocareer-employer-jobs-v1'));
    const storedApps = JSON.parse(await AsyncStorage.getItem('geocareer-employer-apps-v1'));

    expect(storedJobs.some((j) => j.title === 'Edge AI Robotics Intern')).toBe(true);
    expect(storedApps.find((a) => a.id === 'demo-app-1').status).toBe('shortlisted');

    const loadedJobs = await fetchEmployerJobs(null);
    const loadedApps = await fetchEmployerApplications(null);
    expect(loadedJobs.some((j) => j.title === 'Edge AI Robotics Intern')).toBe(true);
    expect(loadedApps.find((a) => a.id === 'demo-app-1').status).toBe('shortlisted');
  });

  it('persists admin employer verification approvals and audit logs in AsyncStorage JSON', async () => {
    await reviewEmployerVerification({
      employerId: 'demo-emp-2',
      status: 'verified',
      reviewNotes: 'Approved GST filing',
      organizationName: 'Sutlej Green Energy & Solar Works',
    });

    const storedEmps = JSON.parse(await AsyncStorage.getItem('geocareer-admin-employers-v1'));
    const storedAudits = JSON.parse(await AsyncStorage.getItem('geocareer-admin-audits-v1'));

    expect(storedEmps.find((e) => e.id === 'demo-emp-2').verification_status).toBe('verified');
    expect(storedAudits[0].action).toBe('verification_verified');

    const verifiedList = await fetchEmployerVerifications('verified');
    expect(verifiedList.items.some((e) => e.id === 'demo-emp-2')).toBe(true);
  });

  it('enqueues and deduplicates offline sync mutations cleanly', async () => {
    await enqueueOfflineSyncAction({
      type: 'toggle_save',
      dedupeKey: 'toggle_save:u1:j1',
      payload: { candidateId: 'u1', jobId: 'j1', nextSaved: true },
    });
    await enqueueOfflineSyncAction({
      type: 'toggle_save',
      dedupeKey: 'toggle_save:u1:j1',
      payload: { candidateId: 'u1', jobId: 'j1', nextSaved: false },
    });

    const queue = await getOfflineSyncQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].payload.nextSaved).toBe(false);
  });

  it('persists candidate filter preferences in Zustand filterStore', () => {
    useFilterStore.getState().setFilterField('category', 'skill');
    useFilterStore.getState().setFilterField('minSalary', 25000);
    expect(useFilterStore.getState().category).toBe('skill');
    expect(useFilterStore.getState().minSalary).toBe(25000);
  });

  it('handles disabled OS location services gracefully without throwing', async () => {
    const spy = jest.spyOn(Location, 'hasServicesEnabledAsync').mockResolvedValueOnce(false);
    const res = await requestAndFetchCurrentLocation();
    expect(res.granted).toBe(false);
    expect(res.status).toBe('services_disabled');
    expect(res.error).toContain('turned off');
    spy.mockRestore();
  });
});
