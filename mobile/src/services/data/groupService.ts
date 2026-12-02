import type { Group, GroupActivity, GroupLeaderboardEntry, GroupMember } from '@/shared/types/groupTypes';
import { getSupabaseClient } from '@/services/supabase/client';
import { requireAuthenticatedUserId } from '@/services/data/userService';
import { logger } from '@/shared/services/logger';

export type GroupChallengeKind = 'gym_streak' | 'study_sessions' | 'finance_discipline';

export type GroupChallenge = {
  id: string;
  groupId: string;
  title: string;
  kind: GroupChallengeKind;
  target: number;
  startsAt: string | null;
  endsAt: string | null;
  createdBy: string;
};

function parseChallengeMeta(description: string | null | undefined): { kind: GroupChallengeKind; target: number } {
  if (!description) return { kind: 'gym_streak', target: 7 };
  try {
    const j = JSON.parse(description) as { kind?: GroupChallengeKind; target?: number };
    const kind = j.kind ?? 'gym_streak';
    const target = typeof j.target === 'number' && j.target > 0 ? j.target : 7;
    return { kind, target };
  } catch (error) {
    logger.debug('groupService.parseChallengeMeta', error);
    return { kind: 'gym_streak', target: 7 };
  }
}

async function countMembers(groupId: string): Promise<number> {
  const supabase = getSupabaseClient();
  const { count, error } = await supabase
    .from('group_members')
    .select('id', { count: 'exact', head: true })
    .eq('group_id', groupId);
  if (error) return 0;
  return count ?? 0;
}

export async function listUserGroups(): Promise<Group[]> {
  try {
    const supabase = getSupabaseClient();
    const userId = await requireAuthenticatedUserId();
    const { data, error } = await supabase
      .from('group_members')
      .select('group_id, groups(id,name,description)')
      .eq('user_id', userId);
    if (error) throw error;
    const out: Group[] = [];
    for (const row of data ?? []) {
      const r = row as unknown as { group_id: string; groups: unknown };
      const raw = r.groups;
      const g = (Array.isArray(raw) ? raw[0] : raw) as
        | { id: string; name: string; description: string | null }
        | undefined
        | null;
      if (!g?.id) continue;
      const memberCount = await countMembers(g.id);
      out.push({
        id: g.id,
        name: g.name,
        description: g.description ?? undefined,
        memberCount,
      });
    }
    return out;
  } catch (error) {
    logger.warn('groupService.listUserGroups', error);
    return [];
  }
}

export async function createGroup(name: string, description?: string): Promise<Group> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { data, error } = await supabase
    .from('groups')
    .insert({
      name: name.trim(),
      description: description?.trim() || null,
      owner_user_id: userId,
    })
    .select('id,name,description')
    .single();
  if (error) throw error;
  const { error: mErr } = await supabase.from('group_members').insert({
    group_id: data.id,
    user_id: userId,
    role: 'owner',
  });
  if (mErr) throw mErr;
  return {
    id: data.id,
    name: data.name,
    description: data.description ?? undefined,
    memberCount: 1,
  };
}

export async function joinGroupById(groupId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { error } = await supabase.from('group_members').insert({
    group_id: groupId,
    user_id: userId,
    role: 'member',
  });
  if (error) throw error;
}

export async function leaveGroup(groupId: string): Promise<void> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { error } = await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId);
  if (error) throw error;
}

export async function listGroupMembers(groupId: string): Promise<GroupMember[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('group_members')
      .select('id,user_id,profiles(username,avatar_uri),group_id')
      .eq('group_id', groupId);
    if (error) throw error;
    return (data ?? []).map((row: any) => ({
      id: row.id,
      userName: row.profiles?.username ?? 'member',
      avatarUrl: row.profiles?.avatar_uri ?? undefined,
      groupId: row.group_id,
    }));
  } catch (error) {
    logger.warn('groupService.listGroupMembers', error);
    return [];
  }
}

export async function listGroupPosts(groupId: string): Promise<GroupActivity[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('group_posts')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false })
      .limit(40);
    if (error) throw error;
    return (data ?? []).map((row: any) => ({
      id: row.id,
      groupId: row.group_id,
      userId: row.user_id,
      type: 'task_completed' as const,
      message: row.body,
      createdAt: row.created_at,
    }));
  } catch (error) {
    logger.warn('groupService.listGroupPosts', error);
    return [];
  }
}

export async function postGroupActivity(groupId: string, message: string): Promise<void> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { error } = await supabase.from('group_posts').insert({
    group_id: groupId,
    user_id: userId,
    body: message.trim(),
  });
  if (error) throw error;
}

export async function listGroupChallenges(groupId: string): Promise<GroupChallenge[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('group_challenges')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row: any) => {
      const meta = parseChallengeMeta(row.description);
      return {
        id: row.id,
        groupId: row.group_id,
        title: row.title,
        kind: meta.kind,
        target: meta.target,
        startsAt: row.starts_at,
        endsAt: row.ends_at,
        createdBy: row.created_by,
      };
    });
  } catch (error) {
    logger.warn('groupService.listGroupChallenges', error);
    return [];
  }
}

export async function createGroupChallenge(input: {
  groupId: string;
  title: string;
  kind: GroupChallengeKind;
  target: number;
  startsAt?: string | null;
  endsAt?: string | null;
}): Promise<GroupChallenge> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const description = JSON.stringify({ kind: input.kind, target: input.target });
  const { data, error } = await supabase
    .from('group_challenges')
    .insert({
      group_id: input.groupId,
      title: input.title.trim(),
      description,
      starts_at: input.startsAt ?? null,
      ends_at: input.endsAt ?? null,
      created_by: userId,
    })
    .select('*')
    .single();
  if (error) throw error;
  return {
    id: data.id,
    groupId: data.group_id,
    title: data.title,
    kind: input.kind,
    target: input.target,
    startsAt: data.starts_at,
    endsAt: data.ends_at,
    createdBy: data.created_by,
  };
}

export async function submitChallengeProgress(input: {
  challengeId: string;
  groupId: string;
  value: number;
  note?: string;
}): Promise<void> {
  const supabase = getSupabaseClient();
  const userId = await requireAuthenticatedUserId();
  const { error } = await supabase.from('group_entries').insert({
    challenge_id: input.challengeId,
    group_id: input.groupId,
    user_id: userId,
    value: input.value,
    note: input.note ?? null,
  });
  if (error) throw error;
}

export async function leaderboardForChallenge(challengeId: string): Promise<GroupLeaderboardEntry[]> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('group_entries')
      .select('user_id, value, group_id')
      .eq('challenge_id', challengeId);
    if (error) throw error;
    const map = new Map<string, { score: number; groupId: string }>();
    for (const row of data ?? []) {
      const r = row as { user_id: string; value: number | null; group_id: string };
      const v = typeof r.value === 'number' ? r.value : 0;
      const cur = map.get(r.user_id) ?? { score: 0, groupId: r.group_id };
      cur.score += v;
      map.set(r.user_id, cur);
    }
    return [...map.entries()]
      .map(([userId, x]) => ({
        userId,
        groupId: x.groupId,
        score: x.score,
        streak: 0,
      }))
      .sort((a, b) => b.score - a.score);
  } catch (error) {
    logger.warn('groupService.leaderboardForChallenge', error);
    return [];
  }
}
