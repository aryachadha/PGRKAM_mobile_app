import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { PUNJAB_HUBS } from '../constants';
import { DEMO_OPPORTUNITIES } from '../constants/demoCatalog';
import { calculateHaversineKm } from '../utils/geo';
import { sanitizeText } from '../features/auth/schemas';

const EMPLOYER_JOBS_STORAGE_KEY = 'geocareer-employer-jobs-v1';
const EMPLOYER_APPS_STORAGE_KEY = 'geocareer-employer-apps-v1';

/**
 * Privacy-safe demo candidates used ONLY when Supabase is unconfigured or offline.
 * Coordinates are coarse (~1-2 km) and explicitly marked is_demo: true.
 */
export const DEMO_CANDIDATES = [
  {
    candidate_id: 'demo-cand-1',
    display_name: 'Simranpreet K.',
    headline: 'React Native & UI Developer',
    education: 'B.Tech CSE',
    experience_years: 2,
    availability_status: 'available',
    coarse_city: 'Mohali (SAS Nagar)',
    coarse_latitude: 30.71,
    coarse_longitude: 76.71,
    skills: ['JavaScript', 'React Native', 'SQL'],
    hasConsent: true,
    is_demo: true,
  },
  {
    candidate_id: 'demo-cand-2',
    display_name: 'Harpreet S.',
    headline: 'ITI Solar & Electrical Technician',
    education: 'ITI/Diploma',
    experience_years: 3,
    availability_status: 'available',
    coarse_city: 'Chandigarh',
    coarse_latitude: 30.73,
    coarse_longitude: 76.78,
    skills: ['Solar PV Installation', 'Electrical Wiring'],
    hasConsent: true,
    is_demo: true,
  },
  {
    candidate_id: 'demo-cand-3',
    display_name: 'Manpreet G.',
    headline: 'EV Logistics & Field Associate',
    education: '10th/12th',
    experience_years: 1,
    availability_status: 'open_to_offers',
    coarse_city: 'Chandigarh',
    coarse_latitude: 30.72,
    coarse_longitude: 76.77,
    skills: ['Two-Wheeler Delivery', 'Customer Support'],
    hasConsent: true,
    is_demo: true,
  },
  {
    candidate_id: 'demo-cand-4',
    display_name: 'Jaswinder B.',
    headline: 'CNC Machinist & AutoCAD Operator',
    education: 'ITI/Diploma',
    experience_years: 4,
    availability_status: 'available',
    coarse_city: 'Ludhiana',
    coarse_latitude: 30.88,
    coarse_longitude: 75.91,
    skills: ['CNC Machining', 'AutoCAD Drafting'],
    hasConsent: true,
    is_demo: true,
  },
];

const INITIAL_EMPLOYER_APPLICATIONS = [
  {
    id: 'demo-app-1',
    job_id: 'demo-job-1',
    job_title: 'React Native Mobile Developer',
    candidate_id: 'demo-cand-1',
    candidate_name: 'Simranpreet K.',
    candidate_headline: 'React Native & UI Developer',
    status: 'submitted',
    match_score: 94,
    cover_note: 'Built 2 Expo apps in Mohali; available immediately.',
    created_at: '2026-11-28T09:30:00Z',
    is_demo: true,
  },
  {
    id: 'demo-app-2',
    job_id: 'demo-job-2',
    job_title: 'Solar PV Field Technician',
    candidate_id: 'demo-cand-2',
    candidate_name: 'Harpreet S.',
    candidate_headline: 'ITI Solar & Electrical Technician',
    status: 'shortlisted',
    match_score: 91,
    cover_note: '3 years rooftop solar installation across Tricity.',
    created_at: '2026-11-27T14:15:00Z',
    is_demo: true,
  },
];

// AsyncStorage-persisted local store for offline/demo employer job CRUD
let localEmployerJobs = DEMO_OPPORTUNITIES.slice(0, 3).map((j) => ({ ...j, is_active: true }));
let localEmployerApplications = INITIAL_EMPLOYER_APPLICATIONS.map((a) => ({ ...a }));
let employerLocalHydrated = false;

async function ensureEmployerLocalHydrated() {
  if (employerLocalHydrated) return;
  employerLocalHydrated = true;
  try {
    const [jobsRaw, appsRaw] = await Promise.all([
      AsyncStorage.getItem(EMPLOYER_JOBS_STORAGE_KEY),
      AsyncStorage.getItem(EMPLOYER_APPS_STORAGE_KEY),
    ]);
    if (jobsRaw) {
      const parsedJobs = JSON.parse(jobsRaw);
      if (Array.isArray(parsedJobs)) localEmployerJobs = parsedJobs;
    }
    if (appsRaw) {
      const parsedApps = JSON.parse(appsRaw);
      if (Array.isArray(parsedApps)) localEmployerApplications = parsedApps;
    }
  } catch {
    // Keep initial defaults if storage is empty or malformed
  }
}

async function persistEmployerLocalState() {
  await Promise.all([
    AsyncStorage.setItem(EMPLOYER_JOBS_STORAGE_KEY, JSON.stringify(localEmployerJobs)).catch(
      () => {}
    ),
    AsyncStorage.setItem(
      EMPLOYER_APPS_STORAGE_KEY,
      JSON.stringify(localEmployerApplications)
    ).catch(() => {}),
  ]);
}

function findCityCoords(cityName) {
  const match = PUNJAB_HUBS.find(
    (h) => h.name.toLowerCase().includes((cityName || '').toLowerCase()) || cityName === h.name
  );
  return match || PUNJAB_HUBS[0];
}

export function scoreCandidateForJob(candidate, job, requiredSkillsOverride = []) {
  const targetSkills =
    requiredSkillsOverride?.length > 0 ? requiredSkillsOverride : job?.skills || [];
  const candSkills = candidate?.skills || [];
  const candSet = new Set(candSkills.map((s) => s.toLowerCase()));

  const matchedSkills = targetSkills.filter((s) => candSet.has(s.toLowerCase()));
  const missingSkills = targetSkills.filter((s) => !candSet.has(s.toLowerCase()));

  const skillScore =
    targetSkills.length > 0 ? (matchedSkills.length / targetSkills.length) * 55 : 35;

  const dist = candidate.distanceKm ?? 10;
  const locScore = dist <= 5 ? 20 : dist <= 15 ? 16 : dist <= 30 ? 11 : 5;

  const candExp = Number(candidate.experience_years ?? 0);
  const reqExp = Number(job?.min_experience_years ?? 0);
  const expScore = candExp >= reqExp ? 15 : Math.max(4, 15 - (reqExp - candExp) * 4);

  const availScore = candidate.availability_status === 'available' ? 10 : 6;
  const matchPercentage = Math.min(100, Math.round(skillScore + locScore + expScore + availScore));

  return { matchPercentage, matchedSkills, missingSkills };
}

export async function fetchEmployerJobs(employerId) {
  await ensureEmployerLocalHydrated();
  if (!isSupabaseConfigured || !supabase || !employerId) {
    return localEmployerJobs;
  }

  const { data, error } = await supabase
    .from('jobs')
    .select('*, job_skills(skills(name))')
    .eq('employer_id', employerId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data || []).map((row) => ({
    ...row,
    skills: (row.job_skills || []).map((js) => js.skills?.name).filter(Boolean),
  }));
}

export async function upsertEmployerJob(employerId, payload, existingJobId = null) {
  const hub = findCityCoords(payload.city);
  const jobRecord = {
    title: sanitizeText(payload.title),
    description: sanitizeText(payload.description),
    responsibilities: sanitizeText(payload.responsibilities || ''),
    qualifications: sanitizeText(payload.qualifications || ''),
    category: payload.category,
    employment_type: payload.employment_type,
    min_experience_years: Number(payload.min_experience_years) || 0,
    education_required: sanitizeText(payload.education_required),
    salary_min: payload.salary_min ? Number(payload.salary_min) : null,
    salary_max: payload.salary_max ? Number(payload.salary_max) : null,
    salary_period: payload.salary_period || 'mo',
    vacancies: Number(payload.vacancies) || 1,
    location_name: sanitizeText(payload.location_name),
    city: sanitizeText(payload.city),
    latitude: hub.latitude,
    longitude: hub.longitude,
    external_apply_url: sanitizeText(payload.external_apply_url || '') || null,
    is_active: true,
  };

  if (!isSupabaseConfigured || !supabase || !employerId) {
    await ensureEmployerLocalHydrated();
    const id = existingJobId || `local-job-${Date.now()}`;
    const item = {
      id,
      ...jobRecord,
      skills: payload.skills || [],
      company: 'Your Organization (Preview)',
      posted_at: new Date().toISOString(),
      is_demo: true,
    };
    if (existingJobId) {
      localEmployerJobs = localEmployerJobs.map((j) => (j.id === existingJobId ? item : j));
    } else {
      localEmployerJobs = [item, ...localEmployerJobs];
    }
    await persistEmployerLocalState();
    return item;
  }

  let savedJob;
  if (existingJobId) {
    const { data, error } = await supabase
      .from('jobs')
      .update(jobRecord)
      .eq('id', existingJobId)
      .eq('employer_id', employerId)
      .select()
      .single();
    if (error) throw error;
    savedJob = data;
  } else {
    const { data, error } = await supabase
      .from('jobs')
      .insert({ ...jobRecord, employer_id: employerId })
      .select()
      .single();
    if (error) throw error;
    savedJob = data;
  }

  // Sync job_skills join table
  if (Array.isArray(payload.skills)) {
    const { data: catalog } = await supabase
      .from('skills')
      .select('id, name')
      .in('name', payload.skills);

    await supabase.from('job_skills').delete().eq('job_id', savedJob.id);
    if (catalog?.length) {
      await supabase
        .from('job_skills')
        .insert(catalog.map((s) => ({ job_id: savedJob.id, skill_id: s.id, is_required: true })));
    }
  }

  return { ...savedJob, skills: payload.skills || [] };
}

export async function toggleEmployerJobActive(employerId, jobId, nextActive) {
  if (!isSupabaseConfigured || !supabase || !employerId) {
    await ensureEmployerLocalHydrated();
    localEmployerJobs = localEmployerJobs.map((j) =>
      j.id === jobId ? { ...j, is_active: nextActive } : j
    );
    await persistEmployerLocalState();
    return nextActive;
  }

  const { error } = await supabase
    .from('jobs')
    .update({ is_active: nextActive })
    .eq('id', jobId)
    .eq('employer_id', employerId);
  if (error) throw error;
  return nextActive;
}

export async function deleteEmployerJob(employerId, jobId) {
  if (!isSupabaseConfigured || !supabase || !employerId) {
    await ensureEmployerLocalHydrated();
    localEmployerJobs = localEmployerJobs.filter((j) => j.id !== jobId);
    await persistEmployerLocalState();
    return true;
  }
  const { error } = await supabase
    .from('jobs')
    .delete()
    .eq('id', jobId)
    .eq('employer_id', employerId);
  if (error) throw error;
  return true;
}

export async function fetchEmployerApplications(employerId) {
  await ensureEmployerLocalHydrated();
  if (!isSupabaseConfigured || !supabase || !employerId) {
    return localEmployerApplications;
  }

  const { data, error } = await supabase
    .from('applications')
    .select(
      '*, jobs!inner(id, title, employer_id), candidate_profiles(headline, profiles(full_name))'
    )
    .eq('jobs.employer_id', employerId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data || []).map((row) => ({
    id: row.id,
    job_id: row.job_id,
    job_title: row.jobs?.title || 'Job Listing',
    candidate_id: row.candidate_id,
    candidate_name: row.candidate_profiles?.profiles?.full_name || 'Applicant',
    candidate_headline: row.candidate_profiles?.headline || 'Candidate',
    status: row.status,
    match_score: row.match_score,
    cover_note: row.cover_note,
    created_at: row.created_at,
  }));
}

export async function updateEmployerApplicationStatus(applicationId, status) {
  if (!isSupabaseConfigured || !supabase) {
    await ensureEmployerLocalHydrated();
    localEmployerApplications = localEmployerApplications.map((a) =>
      a.id === applicationId ? { ...a, status } : a
    );
    await persistEmployerLocalState();
    return status;
  }

  const { error } = await supabase.from('applications').update({ status }).eq('id', applicationId);
  if (error) throw error;
  return status;
}

export async function discoverNearbyCandidates({
  job,
  radiusKm = 25,
  requiredSkills = [],
  minExperience = 0,
  educationFilter = 'all',
}) {
  const lat = job?.latitude ?? 30.7333;
  const lng = job?.longitude ?? 76.7794;
  let candidates = [];

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('get_nearby_consented_candidates', {
      p_lat: lat,
      p_lng: lng,
      p_radius_km: radiusKm,
      p_min_exp: minExperience,
    });
    if (!error && Array.isArray(data)) {
      candidates = data.map((row) => ({
        ...row,
        hasConsent: true,
        is_demo: false,
        distanceKm: row.distance_km,
      }));
    }
  }

  if (candidates.length === 0) {
    candidates = DEMO_CANDIDATES.map((c) => ({
      ...c,
      distanceKm: calculateHaversineKm(lat, lng, c.coarse_latitude, c.coarse_longitude),
    }));
  }

  return candidates
    .filter((c) => {
      if (typeof c.distanceKm === 'number' && c.distanceKm > radiusKm) return false;
      if (Number(c.experience_years ?? 0) < minExperience) return false;
      if (
        educationFilter !== 'all' &&
        !(c.education || '').toLowerCase().includes(educationFilter.toLowerCase())
      ) {
        return false;
      }
      if (requiredSkills.length > 0) {
        const cSet = new Set((c.skills || []).map((s) => s.toLowerCase()));
        const hasAny = requiredSkills.some((req) => cSet.has(req.toLowerCase()));
        if (!hasAny) return false;
      }
      return true;
    })
    .map((c) => {
      const match = scoreCandidateForJob(c, job, requiredSkills);
      return {
        ...c,
        matchPercentage: match.matchPercentage,
        matchedSkills: match.matchedSkills,
        missingSkills: match.missingSkills,
      };
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage);
}

export function resetEmployerDemoStateForTests() {
  employerLocalHydrated = true;
  localEmployerJobs = DEMO_OPPORTUNITIES.slice(0, 3).map((j) => ({ ...j, is_active: true }));
  localEmployerApplications = INITIAL_EMPLOYER_APPLICATIONS.map((a) => ({ ...a }));
  AsyncStorage.multiRemove([EMPLOYER_JOBS_STORAGE_KEY, EMPLOYER_APPS_STORAGE_KEY]).catch(() => {});
}
