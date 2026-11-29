import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/authStore';
import { supabase, isSupabaseConfigured } from '../../services/supabaseClient';
import {
  deleteEmployerJob,
  discoverNearbyCandidates,
  fetchEmployerApplications,
  fetchEmployerJobs,
  toggleEmployerJobActive,
  updateEmployerApplicationStatus,
  upsertEmployerJob,
} from '../../services/employerService';
import { fetchEmployerAnalytics } from '../../services/analyticsService';
import { triggerLightHaptic, triggerSuccessHaptic } from '../../utils/haptics';

export function useEmployerJobsQuery() {
  const user = useAuthStore((state) => state.user);
  return useQuery({
    queryKey: ['employer-jobs', user?.id || 'local'],
    queryFn: () => fetchEmployerJobs(user?.id),
  });
}

export function useSaveEmployerJobMutation() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation({
    mutationFn: ({ payload, existingJobId }) => upsertEmployerJob(user?.id, payload, existingJobId),
    onSuccess: () => {
      triggerSuccessHaptic();
      queryClient.invalidateQueries({ queryKey: ['employer-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
    },
  });
}

export function useToggleEmployerJobMutation() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation({
    mutationFn: ({ jobId, nextActive }) => toggleEmployerJobActive(user?.id, jobId, nextActive),
    onSuccess: () => {
      triggerLightHaptic();
      queryClient.invalidateQueries({ queryKey: ['employer-jobs'] });
    },
  });
}

export function useDeleteEmployerJobMutation() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation({
    mutationFn: (jobId) => deleteEmployerJob(user?.id, jobId),
    onSuccess: () => {
      triggerLightHaptic();
      queryClient.invalidateQueries({ queryKey: ['employer-jobs'] });
    },
  });
}

export function useEmployerApplicationsQuery() {
  const user = useAuthStore((state) => state.user);
  return useQuery({
    queryKey: ['employer-applications', user?.id || 'local'],
    queryFn: () => fetchEmployerApplications(user?.id),
  });
}

export function useUpdateApplicationStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ applicationId, status }) =>
      updateEmployerApplicationStatus(applicationId, status),
    onSuccess: () => {
      triggerSuccessHaptic();
      queryClient.invalidateQueries({ queryKey: ['employer-applications'] });
    },
  });
}

export function useDiscoverCandidatesQuery({
  job,
  radiusKm,
  requiredSkills,
  minExperience,
  educationFilter,
}) {
  return useQuery({
    queryKey: [
      'discover-candidates',
      job?.id || 'none',
      radiusKm,
      requiredSkills.join(','),
      minExperience,
      educationFilter,
    ],
    queryFn: () =>
      discoverNearbyCandidates({
        job,
        radiusKm,
        requiredSkills,
        minExperience,
        educationFilter,
      }),
    enabled: Boolean(job),
  });
}

export function useEmployerAnalyticsQuery() {
  const user = useAuthStore((state) => state.user);
  return useQuery({
    queryKey: ['employer-analytics', user?.id || 'local'],
    queryFn: () => fetchEmployerAnalytics(user?.id),
  });
}

/**
 * Subscribes to Supabase Realtime changes on `candidate_availability` and `applications`
 * so employer counts update automatically without polling.
 */
export function useRealtimeEmployerUpdates() {
  const queryClient = useQueryClient();
  const [liveUpdateCount, setLiveUpdateCount] = useState(0);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    const channel = supabase
      .channel('employer-realtime-feed')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'candidate_availability' },
        () => {
          setLiveUpdateCount((c) => c + 1);
          queryClient.invalidateQueries({ queryKey: ['discover-candidates'] });
        }
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'applications' }, () => {
        setLiveUpdateCount((c) => c + 1);
        queryClient.invalidateQueries({ queryKey: ['employer-applications'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return {
    isRealtimeConnected: Boolean(isSupabaseConfigured && supabase),
    liveUpdateCount,
  };
}
