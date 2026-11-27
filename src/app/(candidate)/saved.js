import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function CandidateSavedScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.CANDIDATE}
      screenTitle="Saved & Applications"
      phaseTarget="Phase 3 & 7"
      summaryText="Offline-cached saved jobs, application status timeline, and deadline reminder notifications."
    />
  );
}
