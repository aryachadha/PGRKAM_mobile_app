import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function CandidateExploreScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.CANDIDATE}
      screenTitle="Explore Opportunities"
      phaseTarget="Phase 3 & 4"
      summaryText="Search, multi-criteria filtering, salary & distance sorting, and interactive Punjab map discovery."
    />
  );
}
