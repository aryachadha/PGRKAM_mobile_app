import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function EmployerAnalyticsScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.EMPLOYER}
      screenTitle="Employer Analytics"
      phaseTarget="Phase 8"
      summaryText="Vacancy conversion rates, most requested skills, and regional candidate availability trends."
    />
  );
}
