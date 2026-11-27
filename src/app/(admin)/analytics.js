import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function AdminAnalyticsScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.ADMIN}
      screenTitle="Mission Analytics"
      phaseTarget="Phase 8 & 9"
      summaryText="District-level opportunity distribution, top demanded skills, and employment category trends across Punjab."
    />
  );
}
