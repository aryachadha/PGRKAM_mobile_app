import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function AdminModerationScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.ADMIN}
      screenTitle="Listing Moderation"
      phaseTarget="Phase 9"
      summaryText="Moderate job posts, skill development programs, and foreign counselling announcements."
    />
  );
}
