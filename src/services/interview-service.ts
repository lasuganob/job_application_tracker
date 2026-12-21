import { isInterviewOutcome, type InterviewInput, type InterviewOutcome } from '@/features/interviews/validation';
import { isUuid } from '@/lib/utils/form-data';
import type { ServiceFailure, ServiceResult } from './application-service';
import type { Viewer } from './current-user';
import { logServiceFailure } from './service-log';
import type { Database } from '@/types/database';

const logFailure = (operation: string, error: unknown) => logServiceFailure('interview-service', operation, error);

type InterviewRpcArgs<K extends 'schedule_interview' | 'update_interview'> = Database['public']['Functions'][K]['Args'];

/**
 * The type generator marks every SQL function parameter as non-null, but plpgsql parameters accept
 * NULL and these functions store it for blank optional fields. This is the only place the
 * generated argument types are widened, and only for the optional interview fields.
 */
function nullableArgs<K extends 'schedule_interview' | 'update_interview'>(args: { [P in keyof InterviewRpcArgs<K>]: InterviewRpcArgs<K>[P] | null }) {
  return args as InterviewRpcArgs<K>;
}

export type Interview = InterviewInput & { id: string; applicationId: string; outcome: InterviewOutcome };

const interviewColumns = 'id, application_id, interview_type, scheduled_at, interviewer_name, meeting_url, location, outcome, notes';

type InterviewRow = {
  id: string;
  application_id: string;
  interview_type: string | null;
  scheduled_at: string | null;
  interviewer_name: string | null;
  meeting_url: string | null;
  location: string | null;
  outcome: string;
  notes: string | null;
};

function toInterview(row: InterviewRow): Interview | null {
  if (!isInterviewOutcome(row.outcome)) return null;
  return {
    id: row.id,
    applicationId: row.application_id,
    interviewType: row.interview_type,
    scheduledAt: row.scheduled_at,
    interviewerName: row.interviewer_name,
    meetingUrl: row.meeting_url,
    location: row.location,
    outcome: row.outcome,
    notes: row.notes,
  };
}

function rpcFailure(operation: string, error: { code?: string }): ServiceFailure {
  if (error.code === 'P0002') return 'not-found';
  logFailure(operation, error);
  return 'failed';
}

/** Interviews for one application, by scheduled time (unscheduled last). Bounded. */
export async function listInterviews(viewer: Viewer, applicationId: string): Promise<ServiceResult<Interview[]>> {
  if (!isUuid(applicationId)) return { ok: false, error: 'not-found' };
  try {
    const { data, error } = await viewer.supabase
      .from('interviews')
      .select(interviewColumns)
      .eq('user_id', viewer.userId)
      .eq('application_id', applicationId)
      .order('scheduled_at', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: true })
      .limit(50);
    if (error || !data) {
      logFailure('listInterviews', error);
      return { ok: false, error: 'failed' };
    }
    const rows = data.map(toInterview);
    if (rows.some((row) => row === null)) return { ok: false, error: 'failed' };
    return { ok: true, data: rows.filter((row): row is Interview => row !== null) };
  } catch (error) {
    logFailure('listInterviews', error);
    return { ok: false, error: 'failed' };
  }
}

export type UpcomingInterview = Interview & { scheduledAt: string; companyName: string; roleTitle: string };

/** Next scheduled interviews across all applications. */
export async function listUpcomingInterviews(viewer: Viewer, now: Date, limit = 5): Promise<ServiceResult<UpcomingInterview[]>> {
  try {
    const { data, error } = await viewer.supabase
      .from('interviews')
      .select(`${interviewColumns}, applications!interviews_application_owner_fkey(company_name, role_title)`)
      .eq('user_id', viewer.userId)
      .eq('outcome', 'scheduled')
      .gte('scheduled_at', now.toISOString())
      .order('scheduled_at', { ascending: true })
      .limit(limit);
    if (error || !data) {
      logFailure('listUpcomingInterviews', error);
      return { ok: false, error: 'failed' };
    }
    const rows: UpcomingInterview[] = [];
    for (const row of data) {
      const interview = toInterview(row);
      if (!interview || !interview.scheduledAt || !row.applications) return { ok: false, error: 'failed' };
      rows.push({ ...interview, scheduledAt: interview.scheduledAt, companyName: row.applications.company_name, roleTitle: row.applications.role_title });
    }
    return { ok: true, data: rows };
  } catch (error) {
    logFailure('listUpcomingInterviews', error);
    return { ok: false, error: 'failed' };
  }
}

/** Creates the interview and its interview_scheduled activity atomically. Status is unchanged. */
export async function scheduleInterview(viewer: Viewer, applicationId: string, input: InterviewInput): Promise<ServiceResult<{ id: string }>> {
  if (!isUuid(applicationId)) return { ok: false, error: 'not-found' };
  try {
    const { data, error } = await viewer.supabase.rpc('schedule_interview', nullableArgs<'schedule_interview'>({
      p_application_id: applicationId,
      p_interview_type: input.interviewType,
      p_scheduled_at: input.scheduledAt,
      p_interviewer_name: input.interviewerName,
      p_meeting_url: input.meetingUrl,
      p_location: input.location,
      p_notes: input.notes,
    }));
    if (error || !data) return { ok: false, error: error ? rpcFailure('scheduleInterview', error) : 'failed' };
    return { ok: true, data: { id: data.id } };
  } catch (error) {
    logFailure('scheduleInterview', error);
    return { ok: false, error: 'failed' };
  }
}

/** Updates details and outcome; the first move to completed records interview_completed. */
export async function updateInterview(
  viewer: Viewer,
  interviewId: string,
  input: InterviewInput & { outcome: InterviewOutcome },
): Promise<ServiceResult<{ id: string; applicationId: string }>> {
  if (!isUuid(interviewId)) return { ok: false, error: 'not-found' };
  try {
    const { data, error } = await viewer.supabase.rpc('update_interview', nullableArgs<'update_interview'>({
      p_interview_id: interviewId,
      p_interview_type: input.interviewType,
      p_scheduled_at: input.scheduledAt,
      p_interviewer_name: input.interviewerName,
      p_meeting_url: input.meetingUrl,
      p_location: input.location,
      p_notes: input.notes,
      p_outcome: input.outcome,
    }));
    if (error || !data) return { ok: false, error: error ? rpcFailure('updateInterview', error) : 'failed' };
    return { ok: true, data: { id: data.id, applicationId: data.application_id } };
  } catch (error) {
    logFailure('updateInterview', error);
    return { ok: false, error: 'failed' };
  }
}
