import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function EmployerDiscoverCandidatesScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.EMPLOYER}
      screenTitle="Discover Candidates"
      phaseTarget="Phase 6"
      variant="employer-candidates"
      summaryText="Radius-filtered geospatial candidate discovery with skill matching percentages, Supabase Realtime counts, and strict consent privacy."
    />
  );
}
