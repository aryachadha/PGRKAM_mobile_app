import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function EmployerDashboardScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.EMPLOYER}
      screenTitle="Employer Dashboard"
      phaseTarget="Phase 6"
      summaryText="Manage PGRKAM-verified hiring pipelines, active vacancies, incoming applications, and nearby talent counts."
    />
  );
}
