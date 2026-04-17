import React, { useCallback, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAppearance } from '@/shared/contexts/AppearanceContext';
import { theme } from '@/shared/theme/theme';
import { getCardShadow } from '@/shared/theme/cardElevation';
import type { Group } from '@/shared/types/groupTypes';
import * as groupService from '@/services/data/groupService';
import type { GroupChallenge, GroupChallengeKind } from '@/services/data/groupService';

const { spacing, typography, borderRadius } = theme;

const KIND_LABEL: Record<GroupChallengeKind, string> = {
  gym_streak: 'Gym streak',
  study_sessions: 'Study sessions',
  finance_discipline: 'Money discipline',
};

export default function GroupHomeScreen() {
  const router = useRouter();
  const { palette, isDark } = useAppearance();
  const lift = getCardShadow(isDark);
  const accent = palette.tabActive;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [challenges, setChallenges] = useState<GroupChallenge[]>([]);
  const [feed, setFeed] = useState<Awaited<ReturnType<typeof groupService.listGroupPosts>>>([]);
  const [members, setMembers] = useState<Awaited<ReturnType<typeof groupService.listGroupMembers>>>([]);
  const [lb, setLb] = useState<Awaited<ReturnType<typeof groupService.leaderboardForChallenge>>>([]);
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [joinId, setJoinId] = useState('');
  const [challengeTitle, setChallengeTitle] = useState('7-day gym streak');
  const [kind, setKind] = useState<GroupChallengeKind>('gym_streak');
  const [target, setTarget] = useState('7');

  const load = useCallback(async () => {
    const list = await groupService.listUserGroups();
    setGroups(list);
  }, []);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        await load();
      } finally {
        setLoading(false);
      }
    })();
  }, [load]);

  useEffect(() => {
    if (groups.length > 0 && !selectedId) setSelectedId(groups[0]!.id);
  }, [groups, selectedId]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
      if (selectedId) {
        const [c, f, m] = await Promise.all([
          groupService.listGroupChallenges(selectedId),
          groupService.listGroupPosts(selectedId),
          groupService.listGroupMembers(selectedId),
        ]);
        setChallenges(c);
        setFeed(f);
        setMembers(m);
        const first = c[0]?.id ?? null;
        setActiveChallengeId(first);
        if (first) {
          const board = await groupService.leaderboardForChallenge(first);
          setLb(board);
        } else {
          setLb([]);
        }
      }
    } catch (e: any) {
      Alert.alert('Group', e?.message ?? 'Could not load crew data.');
    } finally {
      setRefreshing(false);
    }
  }, [load, selectedId]);

  useEffect(() => {
    if (selectedId) void refresh();
  }, [selectedId, refresh]);

  useEffect(() => {
    if (!activeChallengeId) {
      setLb([]);
      return;
    }
    void groupService.leaderboardForChallenge(activeChallengeId).then(setLb);
  }, [activeChallengeId]);

  const onCreate = async () => {
    const n = newName.trim();
    if (!n) return;
    try {
      const g = await groupService.createGroup(n);
      setNewName('');
      await load();
      setSelectedId(g.id);
      Alert.alert('Crew created', 'Share the group id so friends can join.');
    } catch (e: any) {
      Alert.alert('Could not create', e?.message ?? 'Try again signed in.');
    }
  };

  const onJoin = async () => {
    const id = joinId.trim();
    if (!id) return;
    try {
      await groupService.joinGroupById(id);
      setJoinId('');
      await load();
      setSelectedId(id);
    } catch (e: any) {
      Alert.alert('Join failed', e?.message ?? 'Check the id or your membership.');
    }
  };

  const onLeave = async () => {
    if (!selectedId) return;
    Alert.alert('Leave crew?', '', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: async () => {
          try {
            await groupService.leaveGroup(selectedId);
            setSelectedId(null);
            await load();
          } catch (e: any) {
            Alert.alert('Error', e?.message);
          }
        },
      },
    ]);
  };

  const onPost = async () => {
    if (!selectedId) return;
    try {
      await groupService.postGroupActivity(selectedId, 'Checked in — holding the line today.');
      await refresh();
    } catch (e: any) {
      Alert.alert('Post failed', e?.message);
    }
  };

  const onCreateChallenge = async () => {
    if (!selectedId) return;
    const t = parseInt(target, 10);
    try {
      await groupService.createGroupChallenge({
        groupId: selectedId,
        title: challengeTitle.trim() || 'Challenge',
        kind,
        target: Number.isNaN(t) ? 7 : t,
        startsAt: new Date().toISOString(),
        endsAt: new Date(Date.now() + 7 * 86400000).toISOString(),
      });
      setChallengeTitle('7-day gym streak');
      await refresh();
    } catch (e: any) {
      Alert.alert('Challenge', e?.message);
    }
  };

  const logProgress = async () => {
    if (!selectedId || !activeChallengeId) return;
    try {
      await groupService.submitChallengeProgress({
        challengeId: activeChallengeId,
        groupId: selectedId,
        value: 1,
      });
      await refresh();
    } catch (e: any) {
      Alert.alert('Log failed', e?.message);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
        <ActivityIndicator color={accent} style={{ marginTop: spacing.xl }} />
      </SafeAreaView>
    );
  }

  const selected = groups.find((g) => g.id === selectedId);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={palette.text} />
        </Pressable>
        <Text style={[styles.title, { color: palette.text }]}>Crew</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={accent} />}
      >
        <Text style={[styles.kicker, { color: palette.textMuted }]}>Groups are lightweight — challenges + a feed.</Text>

        <View style={[styles.card, { borderColor: palette.border, backgroundColor: palette.card }, lift]}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>Create</Text>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder="Crew name"
            placeholderTextColor={palette.textMuted}
            style={[styles.input, { color: palette.text, borderColor: palette.border }]}
          />
          <Pressable style={[styles.primaryBtn, { backgroundColor: accent }]} onPress={() => void onCreate()}>
            <Text style={styles.primaryBtnLabel}>Create crew</Text>
          </Pressable>
        </View>

        <View style={[styles.card, { borderColor: palette.border, backgroundColor: palette.card }, lift]}>
          <Text style={[styles.cardTitle, { color: palette.text }]}>Join with group id</Text>
          <TextInput
            value={joinId}
            onChangeText={setJoinId}
            placeholder="Paste UUID from host"
            placeholderTextColor={palette.textMuted}
            autoCapitalize="none"
            style={[styles.input, { color: palette.text, borderColor: palette.border }]}
          />
          <Pressable style={[styles.secondaryBtn, { borderColor: accent }]} onPress={() => void onJoin()}>
            <Text style={[styles.secondaryLabel, { color: accent }]}>Join</Text>
          </Pressable>
        </View>

        <Text style={[styles.section, { color: palette.textMuted }]}>YOUR CREWS</Text>
        {groups.length === 0 ? (
          <Text style={[styles.empty, { color: palette.textSecondary }]}>
            No crews yet — create one or join with an id from a friend.
          </Text>
        ) : (
          groups.map((g) => (
            <Pressable
              key={g.id}
              onPress={() => setSelectedId(g.id)}
              style={[
                styles.row,
                { borderColor: palette.border, backgroundColor: selectedId === g.id ? palette.surface : palette.card },
              ]}
            >
              <MaterialIcons name="groups" size={22} color={accent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: palette.text }]}>{g.name}</Text>
                <Text style={[styles.rowMeta, { color: palette.textMuted }]}>
                  {g.memberCount} members · {g.id.slice(0, 8)}…
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={palette.textMuted} />
            </Pressable>
          ))
        )}

        {selected ? (
          <>
            <View style={[styles.card, { borderColor: palette.border, backgroundColor: palette.surface }, lift]}>
              <Text style={[styles.cardTitle, { color: palette.text }]}>{selected.name}</Text>
              <Text style={[styles.mono, { color: palette.textSecondary }]} selectable>
                {selected.id}
              </Text>
              <Pressable onPress={onLeave} style={styles.leave}>
                <Text style={{ color: '#f87171' }}>Leave crew</Text>
              </Pressable>
            </View>

            <Text style={[styles.section, { color: palette.textMuted }]}>CHALLENGE</Text>
            <View style={[styles.card, { borderColor: palette.border, backgroundColor: palette.card }, lift]}>
              <TextInput
                value={challengeTitle}
                onChangeText={setChallengeTitle}
                style={[styles.input, { color: palette.text, borderColor: palette.border }]}
              />
              <View style={styles.kindRow}>
                {(Object.keys(KIND_LABEL) as GroupChallengeKind[]).map((k) => (
                  <Pressable
                    key={k}
                    onPress={() => setKind(k)}
                    style={[
                      styles.kindChip,
                      { borderColor: kind === k ? accent : palette.border },
                      kind === k && { backgroundColor: `${accent}22` },
                    ]}
                  >
                    <Text style={{ color: kind === k ? accent : palette.textSecondary, fontSize: 11 }}>
                      {KIND_LABEL[k]}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <TextInput
                value={target}
                onChangeText={setTarget}
                keyboardType="number-pad"
                placeholder="Target #"
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { color: palette.text, borderColor: palette.border }]}
              />
              <Pressable style={[styles.primaryBtn, { backgroundColor: accent }]} onPress={() => void onCreateChallenge()}>
                <Text style={styles.primaryBtnLabel}>Start challenge</Text>
              </Pressable>
              <Pressable style={[styles.secondaryBtn, { borderColor: palette.border, marginTop: spacing.sm }]} onPress={logProgress}>
                <Text style={[styles.secondaryLabel, { color: palette.text }]}>Log +1 toward active challenge</Text>
              </Pressable>
            </View>

            {challenges.length > 0 ? (
              <View style={{ marginBottom: spacing.sm }}>
                <Text style={[styles.section, { color: palette.textMuted }]}>PICK CHALLENGE FOR BOARD</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {challenges.map((c) => (
                    <Pressable
                      key={c.id}
                      onPress={() => setActiveChallengeId(c.id)}
                      style={[
                        styles.chip,
                        { borderColor: activeChallengeId === c.id ? accent : palette.border },
                      ]}
                    >
                      <Text style={{ color: palette.text, fontSize: 12 }} numberOfLines={1}>
                        {c.title}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <Text style={[styles.section, { color: palette.textMuted }]}>LEADERBOARD</Text>
            <View style={[styles.card, { borderColor: palette.border, backgroundColor: palette.card }, lift]}>
              {lb.length === 0 ? (
                <Text style={{ color: palette.textSecondary }}>No entries yet — log progress.</Text>
              ) : (
                lb.map((row, i) => (
                  <View key={row.userId} style={styles.lbRow}>
                    <Text style={{ color: palette.textMuted, width: 28 }}>#{i + 1}</Text>
                    <Text style={[styles.lbName, { color: palette.text }]} numberOfLines={1}>
                      {row.userId.slice(0, 8)}…
                    </Text>
                    <Text style={{ color: accent, ...typography.bodyStrong }}>{row.score}</Text>
                  </View>
                ))
              )}
            </View>

            <Text style={[styles.section, { color: palette.textMuted }]}>ACTIVITY</Text>
            <Pressable onPress={() => void onPost()} style={{ marginBottom: spacing.sm }}>
              <Text style={{ color: accent }}>Post a check-in</Text>
            </Pressable>
            {feed.map((f) => (
              <View key={f.id} style={[styles.feedRow, { borderColor: palette.border }]}>
                <Text style={[styles.feedMsg, { color: palette.text }]}>{f.message}</Text>
                <Text style={{ color: palette.textMuted, fontSize: 11 }}>
                  {new Date(f.createdAt).toLocaleString()}
                </Text>
              </View>
            ))}

            <Text style={[styles.section, { color: palette.textMuted }]}>MEMBERS ({members.length})</Text>
            {members.map((m) => (
              <Text key={m.id} style={{ color: palette.textSecondary, marginBottom: 4 }}>
                {m.userName}
              </Text>
            ))}
          </>
        ) : null}

        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  title: { ...typography.h2, fontSize: 20 },
  scroll: { padding: spacing.lg, gap: spacing.md },
  kicker: { ...typography.caption, marginBottom: spacing.sm },
  card: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardTitle: { ...typography.bodyStrong },
  input: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    ...typography.body,
  },
  primaryBtn: {
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  primaryBtnLabel: { ...typography.bodyStrong, color: '#0a0a0b' },
  secondaryBtn: {
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  secondaryLabel: { ...typography.bodyStrong },
  section: { ...typography.label, marginTop: spacing.md },
  empty: { ...typography.body, marginVertical: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  rowTitle: { ...typography.bodyStrong },
  rowMeta: { ...typography.caption, marginTop: 2 },
  mono: { ...typography.caption, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  leave: { marginTop: spacing.sm },
  kindRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  kindChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    marginRight: spacing.sm,
    maxWidth: 200,
  },
  lbRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  lbName: { flex: 1, ...typography.body },
  feedRow: {
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  feedMsg: { ...typography.body },
});
