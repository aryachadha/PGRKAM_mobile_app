import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function AdminDashboardScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.ADMIN}
      screenTitle="Admin Overview"
      phaseTarget="Phase 9"
      summaryText="Mission-wide oversight across registered candidates, verified employers, and active Punjab employment opportunities."
    />
  );
}
