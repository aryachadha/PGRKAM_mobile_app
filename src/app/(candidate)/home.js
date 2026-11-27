import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function CandidateHomeScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.CANDIDATE}
      screenTitle="Candidate Home"
      phaseTarget="Phase 3 & 7"
      summaryText="Personalized dashboard for nearby jobs, skill matches, gig work, skill development programs, and foreign counselling initiatives."
    />
  );
}
