import { supabase, isSupabaseConfigured } from './supabaseClient';
import { DEMO_OPPORTUNITIES } from '../constants/demoCatalog';
import { cacheOpportunitiesLocally, getCachedOpportunitiesLocally } from '../database/sqliteClient';
import { calculateHaversineKm } from '../utils/geo';
import { computePersonalizedRecommendation } from './recommendationService';
import { rankOpportunitiesWithMlFallback } from './mlService';

function normalizeJobRow(row) {
  const skills = (row.job_skills || []).map((js) => js.skills?.name).filter(Boolean);

  return {
    id: row.id,
    title: row.title,
    company: row.employer_profiles?.organization_name || 'Verified Employer',
    company_description: row.employer_profiles?.company_description || '',
    industry: row.employer_profiles?.industry || 'General',
    verified_employer: row.employer_profiles?.verification_status === 'verified',
    category: row.category || 'job',
    employment_type: row.employment_type || 'full_time',
    min_experience_years: Number(row.min_experience_years ?? 0),
    education_required: row.education_required || 'Any',
    salary_min: row.salary_min,
    salary_max: row.salary_max,
    salary_period: row.salary_period || 'mo',
    vacancies: row.vacancies || 1,
    location_name: row.location_name,
    city: row.city,
    latitude: row.latitude,
    longitude: row.longitude,
    skills,
    description: row.description,
    responsibilities: row.responsibilities || '',
    qualifications: row.qualifications || '',
    external_apply_url: row.external_apply_url || null,
    posted_at: row.posted_at || row.created_at,
    deadline_at: row.deadline_at || null,
    is_demo: Boolean(row.is_demo),
  };
}

function normalizeSkillProgram(row) {
  return {
    id: row.id,
    title: row.title,
    company: row.organizer,
    company_description: `Skill training sector: ${row.sector}`,
    industry: row.sector,
    verified_employer: true,
    category: 'skill',
    employment_type: 'training',
    min_experience_years: 0,
    education_required: 'Any',
    salary_min: row.stipend_inr || null,
    salary_max: row.stipend_inr || null,
    salary_period: 'stipend',
    vacancies: 30,
    location_name: row.location_name,
    city: row.city,
    latitude: row.latitude,
    longitude: row.longitude,
    skills: [row.sector],
    description: row.description,
    responsibilities: row.duration_weeks
      ? `Duration: ${row.duration_weeks} weeks`
      : 'Hands-on skill certification workshop',
    qualifications: 'Open to eligible Punjab candidates',
    external_apply_url: row.registration_url || null,
    posted_at: row.created_at,
    deadline_at: row.starts_at || null,
    is_demo: Boolean(row.is_demo),
  };
}

function normalizeCounsellingProgram(row) {
  return {
    id: row.id,
    title: row.title,
    company: row.organizer,
    company_description: `Target destinations: ${(row.target_countries || []).join(', ')}`,
    industry: 'Foreign Counselling',
    verified_employer: true,
    category: 'counselling',
    employment_type: 'training',
    min_experience_years: 0,
    education_required: '12th/Graduate',
    salary_min: null,
    salary_max: null,
    salary_period: 'mo',
    vacancies: 50,
    location_name: row.location_name,
    city: row.city,
    latitude: row.latitude,
    longitude: row.longitude,
    skills: ['IELTS Preparation'],
    description: row.description,
    responsibilities: 'Pre-departure guidance and verified overseas pathway check',
    qualifications: 'Bring valid ID and educational records',
    external_apply_url: row.registration_url || null,
    posted_at: row.created_at,
    deadline_at: row.session_date || null,
    is_demo: Boolean(row.is_demo),
  };
}

export function enrichOpportunities(
  items,
  { latitude, longitude, candidateProfile, preferredCategories, weights, affinity }
) {
  return items.map((item) => {
    const distanceKm = calculateHaversineKm(latitude, longitude, item.latitude, item.longitude);
    const match = computePersonalizedRecommendation({
      job: item,
      candidateProfile,
      distanceKm,
      preferredCategories,
      weights,
      affinity,
    });
    return {
      ...item,
      distanceKm,
      matchPercentage: match.totalScore,
      matchedSkills: match.matchedSkills,
      missingSkills: match.missingSkills,
      matchReasons: match.reasons,
      locationRelevance: match.locationRelevance,
      factorBreakdown: match.factorBreakdown,
      modelVersion: match.modelVersion,
    };
  });
}

export async function fetchOpportunities({
  latitude,
  longitude,
  radiusKm = null,
  category = 'all',
  candidateProfile,
  preferredCategories,
  weights,
  affinity,
} = {}) {
  let rawItems = [];
  let source = 'demo';

  if (isSupabaseConfigured && supabase) {
    try {
      if (typeof latitude === 'number' && typeof longitude === 'number' && radiusKm) {
        const { data: rpcRows, error: rpcError } = await supabase.rpc('get_nearby_opportunities', {
          p_lat: latitude,
          p_lng: longitude,
          p_radius_km: radiusKm,
          p_category: category || 'all',
        });

        if (!rpcError && Array.isArray(rpcRows)) {
          rawItems = rpcRows.map((row) => ({
            id: row.id,
            title: row.title,
            company: row.organization_name || 'Verified Employer',
            company_description: '',
            industry: row.industry || 'General',
            verified_employer: Boolean(row.verified_employer),
            category: row.category || 'job',
            employment_type: row.employment_type || 'full_time',
            min_experience_years: Number(row.min_experience_years ?? 0),
            education_required: row.education_required || 'Any',
            salary_min: row.salary_min,
            salary_max: row.salary_max,
            salary_period: row.salary_period || 'mo',
            vacancies: row.vacancies || 1,
            location_name: row.location_name,
            city: row.city,
            latitude: row.latitude,
            longitude: row.longitude,
            skills: [],
            description: row.description,
            responsibilities: row.responsibilities || '',
            qualifications: row.qualifications || '',
            external_apply_url: row.external_apply_url || null,
            posted_at: row.posted_at,
            deadline_at: row.deadline_at || null,
            is_demo: Boolean(row.is_demo),
          }));
          if (rawItems.length > 0) {
            source = 'supabase';
            await cacheOpportunitiesLocally(rawItems);
          }
        }
      }

      if (rawItems.length === 0) {
        const [jobsRes, skillsRes, counsellingRes] = await Promise.all([
          supabase
            .from('jobs')
            .select(
              '*, employer_profiles(organization_name, industry, company_description, verification_status), job_skills(skills(name))'
            )
            .eq('is_active', true)
            .order('posted_at', { ascending: false }),
          supabase.from('skill_programs').select('*').eq('is_active', true),
          supabase.from('counselling_programs').select('*').eq('is_active', true),
        ]);

        if (jobsRes.error) throw jobsRes.error;

        const jobs = (jobsRes.data || []).map(normalizeJobRow);
        const skillProgs = (skillsRes.data || []).map(normalizeSkillProgram);
        const counselProgs = (counsellingRes.data || []).map(normalizeCounsellingProgram);

        rawItems = [...jobs, ...skillProgs, ...counselProgs];
        if (rawItems.length > 0) {
          source = 'supabase';
          await cacheOpportunitiesLocally(rawItems);
        }
      }
    } catch {
      const cached = await getCachedOpportunitiesLocally();
      if (cached.length > 0) {
        rawItems = cached;
        source = 'offline-cache';
      }
    }
  } else {
    const cached = await getCachedOpportunitiesLocally();
    if (cached.length > 0) {
      rawItems = cached;
    }
  }

  if (rawItems.length === 0) {
    rawItems = DEMO_OPPORTUNITIES;
    await cacheOpportunitiesLocally(rawItems);
  }

  const enrichedWithDistance = enrichOpportunities(rawItems, {
    latitude: latitude ?? 30.7333,
    longitude: longitude ?? 76.7794,
    candidateProfile,
    preferredCategories,
    weights,
    affinity,
  });

  const ranked = await rankOpportunitiesWithMlFallback({
    opportunities: enrichedWithDistance,
    candidateProfile,
    preferredCategories,
    weights,
    affinity,
  });

  return {
    items: ranked.items,
    source,
    modelSource: ranked.modelSource,
    modelVersion: ranked.modelVersion,
  };
}

export async function fetchOpportunityById(id, coordsAndProfile = {}) {
  const { items } = await fetchOpportunities(coordsAndProfile);
  return items.find((item) => item.id === id) || null;
}

export function filterAndSortOpportunities(items, filters = {}) {
  const {
    query = '',
    category = 'all',
    maxDistanceKm = null,
    minSalary = null,
    maxExperience = null,
    employmentType = 'all',
    education = 'all',
    sortBy = 'relevance',
  } = filters;

  const q = query.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (employmentType !== 'all' && item.employment_type !== employmentType) return false;

    if (
      education !== 'all' &&
      !(item.education_required || '').toLowerCase().includes(education.toLowerCase())
    ) {
      return false;
    }

    if (
      maxDistanceKm !== null &&
      typeof item.distanceKm === 'number' &&
      item.distanceKm > maxDistanceKm
    ) {
      return false;
    }

    if (minSalary !== null && minSalary > 0) {
      const itemMax = item.salary_max ?? item.salary_min ?? 0;
      const normalizedMonthly = item.salary_period === 'day' ? itemMax * 26 : itemMax;
      if (normalizedMonthly < minSalary) return false;
    }

    if (maxExperience !== null && Number(item.min_experience_years ?? 0) > maxExperience) {
      return false;
    }

    if (q) {
      const haystack = [
        item.title,
        item.company,
        item.city,
        item.location_name,
        ...(item.skills || []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'distance') {
      return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
    }
    if (sortBy === 'newest') {
      return new Date(b.posted_at || 0).getTime() - new Date(a.posted_at || 0).getTime();
    }
    return (b.matchPercentage ?? 0) - (a.matchPercentage ?? 0);
  });
}
