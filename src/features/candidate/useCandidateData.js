import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import { useLocationStore } from '../../store/locationStore';
import { useNotificationStore } from '../../store/notificationStore';
import { fetchOpportunities, fetchOpportunityById } from '../../services/jobsService';
import { buildInteractionAffinity } from '../../services/recommendationService';
import {
  fetchApplications,
  fetchCandidateNotifications,
  fetchRecentlyViewed,
  fetchSavedJobIds,
  recordJobView,
  submitJobApplication,
  toggleSaveJob,
  withdrawApplication,
} from '../../services/candidateService';
import { triggerLightHaptic, triggerSuccessHaptic } from '../../utils/haptics';

export function useActiveCoordinates() {
  const latitude = useLocationStore((state) => state.latitude);
  const longitude = useLocationStore((state) => state.longitude);
  const cityLabel = useLocationStore((state) => state.cityLabel);
  const mode = useLocationStore((state) => state.mode);
  const searchRadiusKm = useLocationStore((state) => state.searchRadiusKm);
  const locationConsent = useLocationStore((state) => state.locationConsent);

  return {
    latitude: latitude ?? 30.7333,
    longitude: longitude ?? 76.7794,
    cityLabel: cityLabel || 'Chandigarh',
    mode,
    searchRadiusKm,
    locationConsent,
  };
}

export function useOpportunitiesQuery() {
  const profile = useAuthStore((state) => state.profile);
  const { latitude, longitude } = useActiveCoordinates();
  const preferredJobCategories = useNotificationStore((state) => state.preferredJobCategories);
  const recommendationWeights = useNotificationStore((state) => state.recommendationWeights);
  const candProfile = profile?.candidateProfile || null;

  return useQuery({
    queryKey: [
      'opportunities',
      latitude,
      longitude,
      candProfile?.skills?.join(',') || 'guest',
      preferredJobCategories.join(','),
      recommendationWeights.skill,
      recommendationWeights.location,
    ],
    queryFn: async () => {
      const [savedIds, apps, recent] = await Promise.all([
        fetchSavedJobIds(profile?.id),
        fetchApplications(profile?.id),
        fetchRecentlyViewed(),
      ]);
      const base = await fetchOpportunities({
        latitude,
        longitude,
        candidateProfile: candProfile,
        preferredCategories: preferredJobCategories,
        weights: recommendationWeights,
      });
      const affinity = buildInteractionAffinity(base.items, {
        savedIds,
        appliedJobIds: apps.map((a) => a.job_id),
        recentlyViewed: recent,
      });
      return fetchOpportunities({
        latitude,
        longitude,
        candidateProfile: candProfile,
        preferredCategories: preferredJobCategories,
        weights: recommendationWeights,
        affinity,
      });
    },
  });
}

export function useOpportunityDetailQuery(id) {
  const profile = useAuthStore((state) => state.profile);
  const { latitude, longitude } = useActiveCoordinates();
  const preferredJobCategories = useNotificationStore((state) => state.preferredJobCategories);
  const recommendationWeights = useNotificationStore((state) => state.recommendationWeights);
  const candProfile = profile?.candidateProfile || null;

  return useQuery({
    queryKey: [
      'opportunity',
      id,
      latitude,
      longitude,
      candProfile?.skills?.join(',') || 'guest',
      recommendationWeights.skill,
    ],
    queryFn: () =>
      fetchOpportunityById(id, {
        latitude,
        longitude,
        candidateProfile: candProfile,
        preferredCategories: preferredJobCategories,
        weights: recommendationWeights,
      }),
    enabled: Boolean(id),
  });
}

export function useSavedJobsQuery() {
  const user = useAuthStore((state) => state.user);
  return useQuery({
    queryKey: ['saved-jobs', user?.id || 'local'],
    queryFn: () => fetchSavedJobIds(user?.id),
  });
}

export function useToggleSaveMutation() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation({
    mutationFn: ({ jobId, isSaved }) => toggleSaveJob(user?.id, jobId, isSaved),
    onSuccess: () => {
      triggerLightHaptic();
      queryClient.invalidateQueries({ queryKey: ['saved-jobs'] });
    },
  });
}

export function useApplicationsQuery() {
  const user = useAuthStore((state) => state.user);
  return useQuery({
    queryKey: ['candidate-applications', user?.id || 'local'],
    queryFn: () => fetchApplications(user?.id),
  });
}

export function useApplyMutation() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation({
    mutationFn: ({ job, coverNote, resumeUrl }) =>
      submitJobApplication({ candidateId: user?.id, job, coverNote, resumeUrl }),
    onSuccess: () => {
      triggerSuccessHaptic();
      queryClient.invalidateQueries({ queryKey: ['candidate-applications'] });
    },
  });
}

export function useWithdrawApplicationMutation() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation({
    mutationFn: (application) => withdrawApplication(user?.id, application),
    onSuccess: () => {
      triggerLightHaptic();
      queryClient.invalidateQueries({ queryKey: ['candidate-applications'] });
    },
  });
}

export function useRecentlyViewedQuery() {
  return useQuery({
    queryKey: ['recently-viewed'],
    queryFn: fetchRecentlyViewed,
  });
}

export function useRecordJobViewMutation() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation({
    mutationFn: (job) => recordJobView(user?.id, job),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recently-viewed'] });
    },
  });
}

export function useCandidateNotificationsQuery() {
  const user = useAuthStore((state) => state.user);
  return useQuery({
    queryKey: ['candidate-notifications', user?.id || 'guest'],
    queryFn: () => fetchCandidateNotifications(user?.id),
  });
}
