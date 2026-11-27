import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function EmployerProfileScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.EMPLOYER}
      screenTitle="Organization Profile"
      phaseTarget="Phase 2 & 6"
      summaryText="Organization details, PGRKAM verification status, office coordinates, and recruitment team settings."
    />
  );
}
