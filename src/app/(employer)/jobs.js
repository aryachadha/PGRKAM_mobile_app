import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function EmployerJobsScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.EMPLOYER}
      screenTitle="Job Listings"
      phaseTarget="Phase 6"
      summaryText="Create, edit, and manage job listings with required skills, coordinates, salary ranges, and application review."
    />
  );
}
