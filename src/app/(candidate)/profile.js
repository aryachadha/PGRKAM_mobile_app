import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function CandidateProfileScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.CANDIDATE}
      screenTitle="Candidate Profile"
      phaseTarget="Phase 2 & 3"
      summaryText="Supabase Auth profile, skills management, resume URL, location-sharing consent, and notification preferences."
    />
  );
}
