import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { PUNJAB_HUBS } from '../constants';
import { DEMO_OPPORTUNITIES } from '../constants/demoCatalog';
import { sanitizeText } from '../features/auth/schemas';

const ADMIN_EMPLOYERS_KEY = 'geocareer-admin-employers-v1';
const ADMIN_LISTINGS_KEY = 'geocareer-admin-listings-v1';
const ADMIN_AUDITS_KEY = 'geocareer-admin-audits-v1';

const INITIAL_DEMO_EMPLOYERS = [
  {
    id: 'demo-emp-1',
    organization_name: 'Punjab Digital Tech Hub Pvt. Ltd.',
    industry: 'Software & Mobile Engineering',
    city: 'Mohali (SAS Nagar)',
    contact_email: 'hr@punjabdigital.example',
    registration_number: 'PB-MOH-2023-4189',
    verification_status: 'verified',
    review_notes: 'Verified CIN & GST certificate on PGRKAM portal.',
    updated_at: '2026-11-27T11:20:00Z',
    is_demo: true,
  },
  {
    id: 'demo-emp-2',
    organization_name: 'Sutlej Green Energy & Solar Works',
    industry: 'Renewable Energy',
    city: 'Chandigarh',
    contact_email: 'talent@sutlejsolar.example',
    registration_number: 'PB-CHD-2025-9921',
    verification_status: 'pending',
    review_notes: 'Awaiting final municipal trade license check.',
    updated_at: '2026-11-29T08:15:00Z',
    is_demo: true,
  },
  {
    id: 'demo-emp-3',
    organization_name: 'Doaba Precision Manufacturing Co.',
    industry: 'Industrial Engineering',
    city: 'Ludhiana',
    contact_email: 'jobs@doabaprecision.example',
    registration_number: 'PB-LDH-2024-7730',
    verification_status: 'pending',
    review_notes: 'Submitted MSME Udyam registration for review.',
    updated_at: '2026-11-28T16:40:00Z',
    is_demo: true,
  },
  {
    id: 'demo-emp-4',
    organization_name: 'Unverified Fast-Track Overseas Desk',
    industry: 'Recruitment Agency',
    city: 'Jalandhar',
    contact_email: 'desk@example.invalid',
    registration_number: 'UNVERIFIED-104',
    verification_status: 'rejected',
    review_notes: 'Missing MEA overseas recruitment license ID.',
    updated_at: '2026-11-26T14:05:00Z',
    is_demo: true,
  },
];

const INITIAL_DEMO_LISTINGS = DEMO_OPPORTUNITIES.map((item) => ({
  id: item.id,
  kind:
    item.category === 'skill'
      ? 'skill_program'
      : item.category === 'counselling'
        ? 'counselling_program'
        : 'job',
  category: item.category,
  title: item.title,
  organizer: item.company,
  city: item.city,
  skills: item.skills || [],
  vacancies: item.vacancies || 1,
  is_active: true,
  moderation_reason: '',
  is_demo: true,
  posted_at: item.posted_at,
}));

const INITIAL_AUDIT_LOGS = [
  {
    id: 'audit-1',
    action: 'verification_verified',
    target_type: 'employer',
    target_label: 'Punjab Digital Tech Hub Pvt. Ltd.',
    details: { notes: 'CIN & GST validated.' },
    created_at: '2026-11-28T10:15:00Z',
  },
  {
    id: 'audit-2',
    action: 'verification_rejected',
    target_type: 'employer',
    target_label: 'Unverified Fast-Track Overseas Desk',
    details: { notes: 'Missing MEA overseas recruitment license ID.' },
    created_at: '2026-11-27T17:30:00Z',
  },
];

let localEmployers = INITIAL_DEMO_EMPLOYERS.map((e) => ({ ...e }));
let localListings = INITIAL_DEMO_LISTINGS.map((l) => ({ ...l }));
let localAuditLogs = INITIAL_AUDIT_LOGS.map((a) => ({ ...a }));
let adminLocalHydrated = false;

async function ensureAdminLocalHydrated() {
  if (adminLocalHydrated) return;
  adminLocalHydrated = true;
  try {
    const [empRaw, listRaw, auditRaw] = await Promise.all([
      AsyncStorage.getItem(ADMIN_EMPLOYERS_KEY),
      AsyncStorage.getItem(ADMIN_LISTINGS_KEY),
      AsyncStorage.getItem(ADMIN_AUDITS_KEY),
    ]);
    if (empRaw) {
      const parsed = JSON.parse(empRaw);
      if (Array.isArray(parsed)) localEmployers = parsed;
    }
    if (listRaw) {
      const parsed = JSON.parse(listRaw);
      if (Array.isArray(parsed)) localListings = parsed;
    }
    if (auditRaw) {
      const parsed = JSON.parse(auditRaw);
      if (Array.isArray(parsed)) localAuditLogs = parsed;
    }
  } catch {
    // Keep defaults when storage is absent or corrupted
  }
}

async function persistAdminLocalState() {
  await Promise.all([
    AsyncStorage.setItem(ADMIN_EMPLOYERS_KEY, JSON.stringify(localEmployers)).catch(() => {}),
    AsyncStorage.setItem(ADMIN_LISTINGS_KEY, JSON.stringify(localListings)).catch(() => {}),
    AsyncStorage.setItem(ADMIN_AUDITS_KEY, JSON.stringify(localAuditLogs)).catch(() => {}),
  ]);
}

function findCityCoords(cityName) {
  const found = PUNJAB_HUBS.find((h) =>
    h.name.toLowerCase().includes((cityName || '').toLowerCase())
  );
  return found || PUNJAB_HUBS[0];
}

export async function fetchEmployerVerifications(statusFilter = 'all') {
  await ensureAdminLocalHydrated();
  let rows = [];
  let source = 'demo';

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('employer_profiles')
        .select(
          'id, organization_name, industry, city, contact_email, verification_status, updated_at, employer_verification(registration_number, review_notes, status)'
        )
        .order('updated_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        rows = data.map((emp) => {
          const latestVerif = Array.isArray(emp.employer_verification)
            ? emp.employer_verification[0]
            : emp.employer_verification;
          return {
            id: emp.id,
            organization_name: emp.organization_name || 'Registered Organization',
            industry: emp.industry || 'General Industry',
            city: emp.city || 'Punjab',
            contact_email: emp.contact_email || '',
            registration_number: latestVerif?.registration_number || 'Pending Filing',
            verification_status: emp.verification_status || 'pending',
            review_notes: latestVerif?.review_notes || '',
            updated_at: emp.updated_at,
            is_demo: false,
          };
        });
        source = 'supabase';
      }
    } catch (_err) {
      rows = [];
    }
  }

  if (rows.length === 0) {
    rows = localEmployers;
    source = 'demo';
  }

  const filtered =
    statusFilter === 'all' ? rows : rows.filter((r) => r.verification_status === statusFilter);

  return { items: filtered, source };
}

export async function reviewEmployerVerification({
  employerId,
  status,
  reviewNotes = '',
  organizationName = 'Employer',
}) {
  const cleanNotes = sanitizeText(reviewNotes);

  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase.rpc('review_employer_verification', {
        p_employer_id: employerId,
        p_status: status,
        p_notes: cleanNotes,
      });
      if (!error) {
        return { ok: true, status, source: 'supabase' };
      }
    } catch (_err) {
      // Fallback below for local demo or unseeded tables
    }
  }

  await ensureAdminLocalHydrated();
  localEmployers = localEmployers.map((emp) =>
    emp.id === employerId
      ? {
          ...emp,
          verification_status: status,
          review_notes: cleanNotes,
          updated_at: new Date().toISOString(),
        }
      : emp
  );

  localAuditLogs = [
    {
      id: `audit-${Date.now()}`,
      action: `verification_${status}`,
      target_type: 'employer',
      target_label: organizationName,
      details: { notes: cleanNotes },
      created_at: new Date().toISOString(),
    },
    ...localAuditLogs,
  ];
  await persistAdminLocalState();

  return { ok: true, status, source: 'demo' };
}

export async function fetchModerationListings(categoryFilter = 'all') {
  await ensureAdminLocalHydrated();
  let rows = [];
  let source = 'demo';

  if (isSupabaseConfigured && supabase) {
    try {
      const [jobsRes, skillRes, counselRes] = await Promise.all([
        supabase
          .from('jobs')
          .select(
            'id, title, category, city, vacancies, is_active, is_demo, created_at, employer_profiles(organization_name)'
          )
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('skill_programs')
          .select('id, title, organizer, sector, city, is_active, is_demo, created_at')
          .order('created_at', { ascending: false })
          .limit(25),
        supabase
          .from('counselling_programs')
          .select('id, title, organizer, city, is_active, is_demo, created_at')
          .order('created_at', { ascending: false })
          .limit(25),
      ]);

      const combined = [
        ...(jobsRes.data || []).map((j) => ({
          id: j.id,
          kind: 'job',
          category: j.category || 'job',
          title: j.title,
          organizer: j.employer_profiles?.organization_name || 'Employer',
          city: j.city,
          skills: [],
          vacancies: j.vacancies || 1,
          is_active: j.is_active !== false,
          moderation_reason: '',
          is_demo: Boolean(j.is_demo),
          posted_at: j.created_at,
        })),
        ...(skillRes.data || []).map((s) => ({
          id: s.id,
          kind: 'skill_program',
          category: 'skill',
          title: s.title,
          organizer: s.organizer,
          city: s.city,
          skills: [s.sector],
          vacancies: 30,
          is_active: s.is_active !== false,
          moderation_reason: '',
          is_demo: Boolean(s.is_demo),
          posted_at: s.created_at,
        })),
        ...(counselRes.data || []).map((c) => ({
          id: c.id,
          kind: 'counselling_program',
          category: 'counselling',
          title: c.title,
          organizer: c.organizer,
          city: c.city,
          skills: ['IELTS Preparation'],
          vacancies: 50,
          is_active: c.is_active !== false,
          moderation_reason: '',
          is_demo: Boolean(c.is_demo),
          posted_at: c.created_at,
        })),
      ];

      if (combined.length > 0) {
        rows = combined;
        source = 'supabase';
      }
    } catch (_err) {
      rows = [];
    }
  }

  if (rows.length === 0) {
    rows = localListings;
    source = 'demo';
  }

  const filtered =
    categoryFilter === 'all' ? rows : rows.filter((item) => item.category === categoryFilter);

  return { items: filtered, source };
}

export async function toggleListingVisibility({
  id,
  kind = 'job',
  nextActive,
  reason = '',
  title = 'Listing',
}) {
  const cleanReason = sanitizeText(reason);

  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase.rpc('moderate_mission_listing', {
        p_kind: kind,
        p_listing_id: id,
        p_is_active: nextActive,
        p_reason: cleanReason,
      });
      if (!error) {
        return { ok: true, isActive: nextActive, source: 'supabase' };
      }
    } catch (_err) {
      // Fallback to local state
    }
  }

  await ensureAdminLocalHydrated();
  localListings = localListings.map((item) =>
    item.id === id ? { ...item, is_active: nextActive, moderation_reason: cleanReason } : item
  );

  localAuditLogs = [
    {
      id: `audit-${Date.now()}`,
      action: nextActive ? 'listing_approved' : 'listing_suspended',
      target_type: kind,
      target_label: title,
      details: { reason: cleanReason || (nextActive ? 'Approved by admin' : 'Suspended by admin') },
      created_at: new Date().toISOString(),
    },
    ...localAuditLogs,
  ];
  await persistAdminLocalState();

  return { ok: true, isActive: nextActive, source: 'demo' };
}

export async function createMissionProgram(payload) {
  const hub = findCityCoords(payload.city);
  const cleanTitle = sanitizeText(payload.title);
  const cleanOrganizer = sanitizeText(payload.organizer);
  const cleanFocus = sanitizeText(payload.focusLabel);
  const cleanCity = sanitizeText(payload.city);
  const cleanLocation = sanitizeText(payload.locationName);
  const cleanDesc = sanitizeText(payload.description);

  if (isSupabaseConfigured && supabase) {
    try {
      if (payload.kind === 'skill_program') {
        const { data, error } = await supabase
          .from('skill_programs')
          .insert({
            title: cleanTitle,
            organizer: cleanOrganizer,
            sector: cleanFocus,
            city: cleanCity,
            location_name: cleanLocation,
            latitude: hub.latitude,
            longitude: hub.longitude,
            description: cleanDesc,
            is_active: true,
          })
          .select()
          .single();
        if (!error && data) {
          return { id: data.id, category: 'skill', ...data };
        }
      } else {
        const { data, error } = await supabase
          .from('counselling_programs')
          .insert({
            title: cleanTitle,
            organizer: cleanOrganizer,
            target_countries: cleanFocus.split(',').map((s) => s.trim()),
            city: cleanCity,
            location_name: cleanLocation,
            latitude: hub.latitude,
            longitude: hub.longitude,
            description: cleanDesc,
            is_active: true,
          })
          .select()
          .single();
        if (!error && data) {
          return { id: data.id, category: 'counselling', ...data };
        }
      }
    } catch (_err) {
      // Fallback below
    }
  }

  const created = {
    id: `local-prog-${Date.now()}`,
    kind: payload.kind,
    category: payload.kind === 'skill_program' ? 'skill' : 'counselling',
    title: cleanTitle,
    organizer: cleanOrganizer,
    city: cleanCity,
    skills: [cleanFocus],
    vacancies: 30,
    is_active: true,
    moderation_reason: '',
    is_demo: true,
    posted_at: new Date().toISOString(),
  };

  await ensureAdminLocalHydrated();
  localListings = [created, ...localListings];
  localAuditLogs = [
    {
      id: `audit-${Date.now()}`,
      action: 'program_published',
      target_type: payload.kind,
      target_label: cleanTitle,
      details: { city: cleanCity },
      created_at: new Date().toISOString(),
    },
    ...localAuditLogs,
  ];
  await persistAdminLocalState();
  return created;
}

export function computeMissionAnalytics({ employers = [], listings = [] } = {}) {
  const totalEmployers = employers.length;
  const verifiedEmployers = employers.filter((e) => e.verification_status === 'verified').length;
  const pendingEmployers = employers.filter((e) => e.verification_status === 'pending').length;
  const rejectedEmployers = employers.filter((e) => e.verification_status === 'rejected').length;

  const activeListings = listings.filter((l) => l.is_active !== false);
  const suspendedListings = listings.length - activeListings.length;

  const categoryCounts = { job: 0, gig: 0, skill: 0, counselling: 0 };
  const districtMap = {};
  const skillMap = {};

  listings.forEach((item) => {
    const cat = item.category || 'job';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;

    const city = item.city || 'Punjab Hub';
    districtMap[city] = (districtMap[city] || 0) + 1;

    (item.skills || []).forEach((s) => {
      skillMap[s] = (skillMap[s] || 0) + 1;
    });
  });

  const maxCat = Math.max(1, ...Object.values(categoryCounts));
  const categoryDistribution = [
    { key: 'job', label: 'Full/Part-Time Jobs', count: categoryCounts.job },
    { key: 'gig', label: 'Local Gigs', count: categoryCounts.gig },
    { key: 'skill', label: 'Skill Training', count: categoryCounts.skill },
    { key: 'counselling', label: 'Foreign Counselling', count: categoryCounts.counselling },
  ].map((row) => ({
    ...row,
    percent: Math.round((row.count / maxCat) * 100),
  }));

  const districtRows = Object.entries(districtMap)
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const maxDistrict = Math.max(1, ...districtRows.map((d) => d.count));
  const districtDistribution = districtRows.map((d) => ({
    ...d,
    percent: Math.round((d.count / maxDistrict) * 100),
  }));

  const skillRows = Object.entries(skillMap)
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const maxSkill = Math.max(1, ...skillRows.map((s) => s.count));
  const topMissionSkills = skillRows.map((s) => ({
    ...s,
    percent: Math.round((s.count / maxSkill) * 100),
  }));

  return {
    summary: {
      totalEmployers,
      verifiedEmployers,
      pendingEmployers,
      rejectedEmployers,
      totalListings: listings.length,
      activeListings: activeListings.length,
      suspendedListings,
      verificationRate:
        totalEmployers > 0 ? Math.round((verifiedEmployers / totalEmployers) * 100) : 0,
    },
    categoryDistribution,
    districtDistribution,
    topMissionSkills,
  };
}

export async function fetchAdminOverview() {
  const [verifRes, listRes] = await Promise.all([
    fetchEmployerVerifications('all'),
    fetchModerationListings('all'),
  ]);

  let candidateCount = 148;
  let applicationCount = 312;
  let auditLogs = localAuditLogs;
  let source =
    verifRes.source === 'supabase' || listRes.source === 'supabase' ? 'supabase' : 'demo';

  if (isSupabaseConfigured && supabase) {
    try {
      const [candCountRes, appCountRes, logsRes] = await Promise.all([
        supabase.from('candidate_profiles').select('id', { count: 'exact', head: true }),
        supabase.from('applications').select('id', { count: 'exact', head: true }),
        supabase
          .from('admin_audit_logs')
          .select('id, action, target_type, target_id, details, created_at')
          .order('created_at', { ascending: false })
          .limit(10),
      ]);

      if (typeof candCountRes.count === 'number') {
        candidateCount = candCountRes.count;
      }
      if (typeof appCountRes.count === 'number') {
        applicationCount = appCountRes.count;
      }
      if (!logsRes.error && Array.isArray(logsRes.data) && logsRes.data.length > 0) {
        auditLogs = logsRes.data.map((row) => ({
          id: row.id,
          action: row.action,
          target_type: row.target_type,
          target_label: row.target_id,
          details: row.details || {},
          created_at: row.created_at,
        }));
      }
    } catch (_err) {
      source = 'demo';
    }
  }

  const analytics = computeMissionAnalytics({
    employers: verifRes.items,
    listings: listRes.items,
  });

  return {
    ...analytics,
    candidateCount,
    applicationCount,
    auditLogs,
    source,
  };
}

export function resetAdminDemoStateForTests() {
  adminLocalHydrated = true;
  localEmployers = INITIAL_DEMO_EMPLOYERS.map((e) => ({ ...e }));
  localListings = INITIAL_DEMO_LISTINGS.map((l) => ({ ...l }));
  localAuditLogs = INITIAL_AUDIT_LOGS.map((a) => ({ ...a }));
  AsyncStorage.multiRemove([ADMIN_EMPLOYERS_KEY, ADMIN_LISTINGS_KEY, ADMIN_AUDITS_KEY]).catch(
    () => {}
  );
}
