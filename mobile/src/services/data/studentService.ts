import type { CustomStudySet, StudySubject } from '@/features/student/types/studyContent';
import { getSupabaseClient } from '@/services/supabase/client';
import { requireAuthenticatedUserId } from '@/services/data/userService';

export interface DeadlineRecord {
  id: string;
  title: string;
  dateStr: string;
  note?: string;
}

export interface DayStudyData {
  sessions: number;
  lastMethodId?: string;
}

export type StudySessionsMap = Record<string, DayStudyData>;

type StudySessionRow = {
  id: string;
  user_id: string;
  started_at: string;
  ended_at: string | null;
  method_id: string | null;
  duration_minutes: number;
};

type DeadlineRow = {
  id: string;
  user_id: string;
  title: string;
  due_at: string;
  note: string | null;
};

type StudyContentRow = {
  id: string;
  user_id: string;
  mode: string;
  title: string;
  subject: StudySubject;
  topic: string;
  summary: string | null;
  payload: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export async function getStudySessionsMap(): Promise<StudySessionsMap> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('study_sessions')
    .select('id,user_id,started_at,ended_at,method_id,duration_minutes')
    .eq('user_id', userId)
    .order('started_at', { ascending: false })
    .returns<StudySessionRow[]>();
  if (error) throw error;
  const out: StudySessionsMap = {};
  for (const row of data ?? []) {
    const key = row.started_at.slice(0, 10);
    const prev = out[key] ?? { sessions: 0 };
    out[key] = {
      sessions: prev.sessions + 1,
      lastMethodId: prev.lastMethodId ?? row.method_id ?? undefined,
    };
  }
  return out;
}

export async function recordStudySessionRemote(dateStr: string, methodId?: string): Promise<StudySessionsMap> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const startedAt = `${dateStr}T12:00:00.000Z`;
  const { error } = await supabase.from('study_sessions').insert({
    user_id: userId,
    started_at: startedAt,
    ended_at: startedAt,
    method_id: methodId ?? null,
    duration_minutes: 25,
  });
  if (error) throw error;
  return getStudySessionsMap();
}

export async function getDeadlinesRemote(): Promise<DeadlineRecord[]> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('deadlines')
    .select('*')
    .eq('user_id', userId)
    .order('due_at', { ascending: true })
    .returns<DeadlineRow[]>();
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    dateStr: row.due_at.slice(0, 10),
    note: row.note ?? undefined,
  }));
}

export async function addDeadlineRemote(
  deadline: Omit<DeadlineRecord, 'id'>
): Promise<DeadlineRecord> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('deadlines')
    .insert({
      user_id: userId,
      title: deadline.title,
      due_at: `${deadline.dateStr}T12:00:00.000Z`,
      note: deadline.note ?? null,
    })
    .select('*')
    .single<DeadlineRow>();
  if (error) throw error;
  return {
    id: data.id,
    title: data.title,
    dateStr: data.due_at.slice(0, 10),
    note: data.note ?? undefined,
  };
}

export async function updateDeadlineRemote(
  id: string,
  updates: Partial<Omit<DeadlineRecord, 'id'>>
): Promise<void> {
  const supabase = getSupabaseClient();
  const payload: Record<string, unknown> = {};
  if (updates.title != null) payload.title = updates.title;
  if (updates.dateStr != null) payload.due_at = `${updates.dateStr}T12:00:00.000Z`;
  if (updates.note !== undefined) payload.note = updates.note ?? null;
  const { error } = await supabase.from('deadlines').update(payload).eq('id', id);
  if (error) throw error;
}

export async function deleteDeadlineRemote(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('deadlines').delete().eq('id', id);
  if (error) throw error;
}

export async function loadCustomStudySetsRemote(): Promise<CustomStudySet[]> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('study_content')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .returns<StudyContentRow[]>();
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    mode: row.mode as CustomStudySet['mode'],
    title: row.title,
    subject: row.subject,
    topic: row.topic,
    summary: row.summary ?? undefined,
    flashcards: (row.payload.flashcards as CustomStudySet['flashcards']) ?? undefined,
    quiz: (row.payload.quiz as CustomStudySet['quiz']) ?? undefined,
    guide: (row.payload.guide as CustomStudySet['guide']) ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function saveCustomStudySetsRemote(items: CustomStudySet[]): Promise<void> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { error: deleteError } = await supabase.from('study_content').delete().eq('user_id', userId);
  if (deleteError) throw deleteError;
  if (items.length === 0) return;
  const rows = items.map((item) => ({
    id: item.id,
    user_id: userId,
    mode: item.mode,
    title: item.title,
    subject: item.subject,
    topic: item.topic,
    summary: item.summary ?? null,
    payload: {
      flashcards: item.flashcards ?? null,
      quiz: item.quiz ?? null,
      guide: item.guide ?? null,
    },
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  }));
  const { error } = await supabase.from('study_content').insert(rows);
  if (error) throw error;
}

export async function listSubjects() {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('subjects')
    .select('*')
    .eq('user_id', userId)
    .order('name', { ascending: true });
  if (error) throw error;
  return data ?? [];
}
