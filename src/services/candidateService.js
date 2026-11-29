import { supabase, isSupabaseConfigured } from './supabaseClient';
import { enqueueOfflineSyncAction } from './syncQueueService';
import {
  getLocalApplications,
  getRecentlyViewedLocally,
  getSavedJobIdsLocally,
  recordRecentlyViewedLocally,
  saveLocalApplication,
  setSavedJobLocally,
} from '../database/sqliteClient';
import { sanitizeText } from '../features/auth/schemas';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(val) {
  return typeof val === 'string' && UUID_REGEX.test(val);
}

export async function fetchSavedJobIds(candidateId) {
  const localIds = await getSavedJobIdsLocally();
  if (!isSupabaseConfigured || !supabase || !candidateId) {
    return localIds;
  }

  try {
    const { data, error } = await supabase
      .from('saved_jobs')
      .select('job_id')
      .eq('candidate_id', candidateId);

    if (error) throw error;

    const remoteIds = (data || []).map((row) => row.job_id);
    return Array.from(new Set([...remoteIds, ...localIds]));
  } catch {
    return localIds;
  }
}

export async function toggleSaveJob(candidateId, jobId, currentlySaved) {
  const nextSaved = !currentlySaved;
  await setSavedJobLocally(jobId, nextSaved);

  if (isSupabaseConfigured && supabase && candidateId && isUuid(jobId)) {
    try {
      if (nextSaved) {
        await supabase.from('saved_jobs').upsert({ candidate_id: candidateId, job_id: jobId });
      } else {
        await supabase
          .from('saved_jobs')
          .delete()
          .eq('candidate_id', candidateId)
          .eq('job_id', jobId);
      }

      await supabase.from('user_activity').insert({
        user_id: candidateId,
        job_id: jobId,
        activity_type: nextSaved ? 'save' : 'unsave',
      });
    } catch {
      await enqueueOfflineSyncAction({
        type: 'toggle_save',
        dedupeKey: `toggle_save:${candidateId}:${jobId}`,
        payload: { candidateId, jobId, nextSaved },
      });
    }
  }

  return nextSaved;
}

export async function fetchApplications(candidateId) {
  const localApps = await getLocalApplications();
  if (!isSupabaseConfigured || !supabase || !candidateId) {
    return localApps;
  }

  try {
    const { data, error } = await supabase
      .from('applications')
      .select('*, jobs(id, title, city, location_name, employer_profiles(organization_name))')
      .eq('candidate_id', candidateId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const remoteApps = (data || []).map((row) => ({
      id: row.id,
      job_id: row.job_id,
      title: row.jobs?.title || 'Opportunity',
      company: row.jobs?.employer_profiles?.organization_name || 'Employer',
      city: row.jobs?.city || '',
      status: row.status,
      cover_note: row.cover_note,
      match_score: row.match_score,
      created_at: row.created_at,
    }));

    const remoteJobIds = new Set(remoteApps.map((a) => a.job_id));
    return [...remoteApps, ...localApps.filter((a) => !remoteJobIds.has(a.job_id))];
  } catch {
    return localApps;
  }
}

export async function submitJobApplication({ candidateId, job, coverNote = '', resumeUrl = '' }) {
  if (!job?.id) throw new Error('Invalid opportunity.');

  const existing = await getLocalApplications();
  if (existing.some((a) => a.job_id === job.id && a.status !== 'withdrawn')) {
    throw new Error('You have already applied for this opportunity.');
  }

  const record = {
    id: `local-app-${job.id}`,
    job_id: job.id,
    title: job.title,
    company: job.company,
    city: job.city,
    status: 'submitted',
    cover_note: sanitizeText(coverNote),
    resume_url: sanitizeText(resumeUrl),
    match_score: job.matchPercentage ?? null,
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase && candidateId && isUuid(job.id)) {
    const { data, error } = await supabase
      .from('applications')
      .insert({
        job_id: job.id,
        candidate_id: candidateId,
        cover_note: record.cover_note,
        resume_url: record.resume_url || null,
        match_score: record.match_score,
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('You have already applied for this opportunity.');
      }
      throw error;
    }

    record.id = data.id;
    record.created_at = data.created_at;

    await supabase.from('user_activity').insert({
      user_id: candidateId,
      job_id: job.id,
      activity_type: 'apply',
    });
  }

  await saveLocalApplication(record);
  return record;
}

export async function withdrawApplication(candidateId, application) {
  if (!application?.job_id) return null;

  const updated = { ...application, status: 'withdrawn' };
  await saveLocalApplication(updated);

  if (isSupabaseConfigured && supabase && candidateId && isUuid(application.id)) {
    await supabase
      .from('applications')
      .update({ status: 'withdrawn' })
      .eq('id', application.id)
      .eq('candidate_id', candidateId);
  }

  return updated;
}

export async function recordJobView(candidateId, job) {
  if (!job?.id) return;
  await recordRecentlyViewedLocally(job);

  if (isSupabaseConfigured && supabase && candidateId && isUuid(job.id)) {
    await supabase.from('user_activity').insert({
      user_id: candidateId,
      job_id: job.id,
      activity_type: 'view',
    });
  }
}

export async function fetchRecentlyViewed() {
  return getRecentlyViewedLocally();
}

export async function fetchCandidateNotifications(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw error;
    return data || [];
  } catch {
    return [];
  }
}
