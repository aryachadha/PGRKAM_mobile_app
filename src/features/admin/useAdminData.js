import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createMissionProgram,
  fetchAdminOverview,
  fetchEmployerVerifications,
  fetchModerationListings,
  reviewEmployerVerification,
  toggleListingVisibility,
} from '../../services/adminService';
import { triggerLightHaptic, triggerSuccessHaptic } from '../../utils/haptics';

export function useAdminOverviewQuery() {
  return useQuery({
    queryKey: ['admin-overview'],
    queryFn: fetchAdminOverview,
  });
}

export function useEmployerVerificationsQuery(statusFilter = 'all') {
  return useQuery({
    queryKey: ['admin-verifications', statusFilter],
    queryFn: () => fetchEmployerVerifications(statusFilter),
  });
}

export function useReviewVerificationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reviewEmployerVerification,
    onSuccess: () => {
      triggerSuccessHaptic();
      queryClient.invalidateQueries({ queryKey: ['admin-verifications'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
  });
}

export function useModerationListingsQuery(categoryFilter = 'all') {
  return useQuery({
    queryKey: ['admin-moderation', categoryFilter],
    queryFn: () => fetchModerationListings(categoryFilter),
  });
}

export function useToggleListingVisibilityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: toggleListingVisibility,
    onSuccess: () => {
      triggerLightHaptic();
      queryClient.invalidateQueries({ queryKey: ['admin-moderation'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
    },
  });
}

export function useCreateMissionProgramMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createMissionProgram,
    onSuccess: () => {
      triggerSuccessHaptic();
      queryClient.invalidateQueries({ queryKey: ['admin-moderation'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
    },
  });
}
