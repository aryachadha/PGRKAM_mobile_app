import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function AdminVerificationsScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.ADMIN}
      screenTitle="Employer Verification"
      phaseTarget="Phase 9"
      summaryText="Review employer credentials, approve verified organizations, and enforce audit trails."
    />
  );
}
