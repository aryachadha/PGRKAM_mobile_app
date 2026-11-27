import { USER_ROLES } from '../constants';

export const CANDIDATE_TABS = [
  { name: 'home', title: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { name: 'explore', title: 'Explore', icon: 'compass-outline', activeIcon: 'compass' },
  { name: 'ar-camera', title: 'AR View', icon: 'scan-outline', activeIcon: 'scan' },
  { name: 'saved', title: 'Saved', icon: 'bookmark-outline', activeIcon: 'bookmark' },
  { name: 'profile', title: 'Profile', icon: 'person-outline', activeIcon: 'person' },
];

export const EMPLOYER_TABS = [
  { name: 'dashboard', title: 'Dashboard', icon: 'grid-outline', activeIcon: 'grid' },
  { name: 'jobs', title: 'Jobs', icon: 'briefcase-outline', activeIcon: 'briefcase' },
  { name: 'discover', title: 'Candidates', icon: 'people-outline', activeIcon: 'people' },
  { name: 'analytics', title: 'Analytics', icon: 'bar-chart-outline', activeIcon: 'bar-chart' },
  { name: 'profile', title: 'Profile', icon: 'business-outline', activeIcon: 'business' },
];

export const ADMIN_TABS = [
  {
    name: 'dashboard',
    title: 'Overview',
    icon: 'shield-checkmark-outline',
    activeIcon: 'shield-checkmark',
  },
  {
    name: 'verifications',
    title: 'Verify',
    icon: 'checkmark-done-outline',
    activeIcon: 'checkmark-done',
  },
  { name: 'moderation', title: 'Moderate', icon: 'layers-outline', activeIcon: 'layers' },
  { name: 'analytics', title: 'Analytics', icon: 'pie-chart-outline', activeIcon: 'pie-chart' },
];

export function getHomeRouteForRole(role) {
  switch (role) {
    case USER_ROLES.EMPLOYER:
      return '/(employer)/dashboard';
    case USER_ROLES.ADMIN:
      return '/(admin)/dashboard';
    case USER_ROLES.CANDIDATE:
    default:
      return '/(candidate)/home';
  }
}
