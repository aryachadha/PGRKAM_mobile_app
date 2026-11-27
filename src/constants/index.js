/**
 * Core Application Constants for GeoCareer AR (PGRKAM)
 */

export const USER_ROLES = {
  CANDIDATE: 'candidate',
  EMPLOYER: 'employer',
  ADMIN: 'admin',
};

export const ROLE_LABELS = {
  [USER_ROLES.CANDIDATE]: 'Candidate',
  [USER_ROLES.EMPLOYER]: 'Employer',
  [USER_ROLES.ADMIN]: 'Administrator',
};

export const OPPORTUNITY_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'job', label: 'Full-Time Jobs' },
  { id: 'gig', label: 'Gig Work' },
  { id: 'skill', label: 'Skill Programs' },
  { id: 'counselling', label: 'Foreign Counselling' },
];

export const PUNJAB_HUBS = [
  { name: 'Chandigarh', district: 'UT / Tricity', latitude: 30.7333, longitude: 76.7794 },
  { name: 'Mohali (SAS Nagar)', district: 'SAS Nagar', latitude: 30.7046, longitude: 76.7179 },
  { name: 'Ludhiana', district: 'Ludhiana', latitude: 30.901, longitude: 75.8573 },
  { name: 'Amritsar', district: 'Amritsar', latitude: 31.634, longitude: 74.8723 },
  { name: 'Jalandhar', district: 'Jalandhar', latitude: 31.326, longitude: 75.5762 },
  { name: 'Patiala', district: 'Patiala', latitude: 30.3398, longitude: 76.3869 },
];

export const APP_INFO = {
  name: 'GeoCareer AR',
  mission: 'Punjab Ghar Ghar Rozgar and Karobar Mission (PGRKAM)',
  version: '1.0.0-phase1',
  demoNotice:
    'Preview records shown during foundation setup are labeled sample data and do not represent live verified government vacancies.',
};
