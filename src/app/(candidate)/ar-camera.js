import React from 'react';
import { RoleFoundationWorkspace } from '../../features/shared/RoleFoundationWorkspace';
import { USER_ROLES } from '../../constants';

export default function CandidateARCameraScreen() {
  return (
    <RoleFoundationWorkspace
      role={USER_ROLES.CANDIDATE}
      screenTitle="AR Opportunity View"
      phaseTarget="Phase 5"
      variant="ar-preview"
      summaryText="Signature geospatial AR mode combining live camera preview, GPS coordinates, and compass heading overlays."
    />
  );
}
