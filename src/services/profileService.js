import { supabase, isSupabaseConfigured } from './supabaseClient';
import { sanitizeText } from '../features/auth/schemas';
import { PUNJAB_HUBS } from '../constants';

export const DEFAULT_SKILLS = [
  'JavaScript',
  'React Native',
  'Python',
  'SQL',
  'Customer Support',
  'Two-Wheeler Delivery',
  'Solar PV Installation',
  'Electrical Wiring',
  'CNC Machining',
  'Tally & GST',
  'Digital Marketing',
  'IELTS Preparation',
  'Healthcare Nursing Aid',
  'AutoCAD Drafting',
];

function findCityCoords(cityName) {
  const match = PUNJAB_HUBS.find(
    (h) => h.name.toLowerCase().includes((cityName || '').toLowerCase()) || cityName === h.name
  );
  return match || PUNJAB_HUBS[0];
}

export function calculateCandidateCompletion(payload) {
  const checks = [
    Boolean(payload.fullName),
    Boolean(payload.phone),
    Boolean(payload.headline),
    Boolean(payload.education),
    payload.experienceYears !== undefined && payload.experienceYears !== '',
    Array.isArray(payload.skills) && payload.skills.length > 0,
    Array.isArray(payload.preferredCategories) && payload.preferredCategories.length > 0,
    Array.isArray(payload.preferredLocations) && payload.preferredLocations.length > 0,
    Boolean(payload.resumeUrl),
    Boolean(payload.city),
  ];
  const score = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  return Math.max(20, Math.min(100, score));
}

export async function fetchFullProfile(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return null;

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (profileError) throw profileError;

  if (profile.role === 'employer') {
    const { data: employer } = await supabase
      .from('employer_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    return { ...profile, employerProfile: employer || null, candidateProfile: null };
  }

  if (profile.role === 'candidate') {
    const { data: candidate } = await supabase
      .from('candidate_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    const { data: skillRows } = await supabase
      .from('candidate_skills')
      .select('skill_id, proficiency_level, skills(id, name)')
      .eq('candidate_id', userId);

    const skillNames = (skillRows || []).map((row) => row.skills?.name).filter(Boolean);

    return {
      ...profile,
      candidateProfile: candidate ? { ...candidate, skills: skillNames } : { skills: skillNames },
      employerProfile: null,
    };
  }

  return { ...profile, candidateProfile: null, employerProfile: null };
}

export async function fetchAllSkills() {
  if (!isSupabaseConfigured || !supabase) {
    return DEFAULT_SKILLS.map((name, idx) => ({ id: `local-${idx}`, name }));
  }
  const { data, error } = await supabase
    .from('skills')
    .select('id, name, category')
    .eq('is_active', true)
    .order('name');

  if (error || !data?.length) {
    return DEFAULT_SKILLS.map((name, idx) => ({ id: `local-${idx}`, name }));
  }
  return data;
}

export async function uploadAvatarImage(userId, localUri) {
  if (!isSupabaseConfigured || !supabase) {
    return localUri;
  }

  const response = await fetch(localUri);
  const arrayBuffer = await response.arrayBuffer();
  const ext = localUri.split('.').pop()?.toLowerCase() === 'png' ? 'png' : 'jpg';
  const filePath = `${userId}/avatar-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, arrayBuffer, {
      contentType: ext === 'png' ? 'image/png' : 'image/jpeg',
      upsert: true,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
  return data.publicUrl;
}

export async function upsertCandidateProfile(userId, payload) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in .env.');
  }

  const cityHub = findCityCoords(payload.city);
  const completion = calculateCandidateCompletion(payload);

  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      full_name: sanitizeText(payload.fullName),
      phone: sanitizeText(payload.phone),
      avatar_url: payload.avatarUrl || null,
      onboarding_completed: true,
    })
    .eq('id', userId);

  if (profileError) throw profileError;

  const { error: candError } = await supabase.from('candidate_profiles').upsert({
    id: userId,
    headline: sanitizeText(payload.headline),
    education: sanitizeText(payload.education),
    experience_years: Number(payload.experienceYears) || 0,
    preferred_job_categories: payload.preferredCategories,
    preferred_locations: payload.preferredLocations,
    expected_salary_min: payload.expectedSalaryMin ? Number(payload.expectedSalaryMin) : null,
    expected_salary_max: payload.expectedSalaryMax ? Number(payload.expectedSalaryMax) : null,
    employment_type: payload.employmentType,
    resume_url: sanitizeText(payload.resumeUrl) || null,
    languages: payload.languages,
    availability_status: payload.availabilityStatus,
    location_consent: Boolean(payload.locationConsent),
    city: sanitizeText(payload.city),
    latitude: cityHub.latitude,
    longitude: cityHub.longitude,
    profile_completion: completion,
  });

  if (candError) throw candError;

  // Sync normalized candidate_skills
  if (Array.isArray(payload.skills)) {
    const { data: catalogSkills } = await supabase
      .from('skills')
      .select('id, name')
      .in('name', payload.skills);

    await supabase.from('candidate_skills').delete().eq('candidate_id', userId);

    if (catalogSkills?.length) {
      const inserts = catalogSkills.map((s) => ({
        candidate_id: userId,
        skill_id: s.id,
        proficiency_level: 'intermediate',
      }));
      await supabase.from('candidate_skills').insert(inserts);
    }
  }

  // Sync privacy-safe coarse availability for Realtime employer discovery
  await supabase.from('candidate_availability').upsert({
    candidate_id: userId,
    is_available: payload.availabilityStatus !== 'not_looking',
    consent_granted: Boolean(payload.locationConsent),
    coarse_city: sanitizeText(payload.city),
    coarse_latitude: Number(cityHub.latitude.toFixed(2)),
    coarse_longitude: Number(cityHub.longitude.toFixed(2)),
  });

  return fetchFullProfile(userId);
}

export async function upsertEmployerProfile(userId, payload) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured in .env.');
  }

  const cityHub = findCityCoords(payload.city);

  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      full_name: sanitizeText(payload.fullName),
      phone: sanitizeText(payload.phone),
      avatar_url: payload.avatarUrl || null,
      onboarding_completed: true,
    })
    .eq('id', userId);

  if (profileError) throw profileError;

  const { error: empError } = await supabase.from('employer_profiles').upsert({
    id: userId,
    organization_name: sanitizeText(payload.organizationName),
    industry: sanitizeText(payload.industry),
    contact_email: sanitizeText(payload.contactEmail).toLowerCase(),
    contact_phone: sanitizeText(payload.contactPhone),
    website_url: sanitizeText(payload.websiteUrl) || '',
    company_description: sanitizeText(payload.companyDescription),
    organization_location: sanitizeText(payload.organizationLocation),
    city: sanitizeText(payload.city),
    latitude: cityHub.latitude,
    longitude: cityHub.longitude,
  });

  if (empError) throw empError;

  // Ensure a verification request row exists
  const { data: existingVerification } = await supabase
    .from('employer_verification')
    .select('id')
    .eq('employer_id', userId)
    .maybeSingle();

  if (!existingVerification) {
    await supabase.from('employer_verification').insert({
      employer_id: userId,
      status: 'pending',
    });
  }

  return fetchFullProfile(userId);
}
