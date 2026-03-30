import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAchievementsContext } from '@/contexts/AchievementContext';
import { useAppearance } from '@/contexts/AppearanceContext';
import { getCardShadow } from '@/lib/cardElevation';
import type { TrophyTier } from '@/lib/achievementTypes';
import { loadAchievementDashboardState, type AchievementDashboardState } from '@/lib/achievementUiState';
import { theme } from '@/lib/theme';

const { spacing, typography, borderRadius } = theme;

function trophyAccent(tier: TrophyTier): string {
  switch (tier) {
    case 'bronze':
      return '#b87333';
    case 'silver':
      return '#9ca3af';
    case 'gold':
      return '#d4a574';
    case 'platinum':
      return '#c4b5fd';
    case 'legendary':
      return '#f472b6';
    case 'special':
    default:
      return '#38bdf8';
  }
}

function formatUnlockedDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function MilestoneCard({
  label,
  headline,
  sub,
  progress,
  palette,
  isDark,
}: {
  label: string;
  headline: string;
  sub: string;
  progress: number;
  palette: ReturnType<typeof useAppearance>['palette'];
  isDark: boolean;
}) {
  const lift = getCardShadow(isDark);
  const pct = Math.round(Math.min(1, Math.max(0, progress)) * 100);
  return (
    <View style={[styles.milestoneCard, { backgroundColor: palette.card, borderColor: palette.border }, lift]}>
      <Text style={[styles.milestoneLabel, { color: palette.textMuted }]}>{label}</Text>
      <Text style={[styles.milestoneHeadline, { color: palette.text }]}>{headline}</Text>
      <Text style={[styles.milestoneSub, { color: palette.textSecondary }]}>{sub}</Text>
      <View style={[styles.progressTrack, { backgroundColor: palette.border }]}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${pct}%`,
              backgroundColor: palette.tabActive,
            },
          ]}
        />
      </View>
    </View>
  );
}

export default function AchievementsScreen() {
  const { palette, isDark } = useAppearance();
  const { syncNow } = useAchievementsContext();
  const [state, setState] = useState<AchievementDashboardState | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const s = await loadAchievementDashboardState();
    setState(s);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await syncNow();
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [syncNow, load]);

  const lift = getCardShadow(isDark);

  if (!state) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
        <View style={styles.loaderWrap}>
          <ActivityIndicator color={palette.tabActive} />
        </View>
      </SafeAreaView>
    );
  }

  const { metrics, trophyRow, stickers, lockedStickers, lockedTrophies, nextTask, nextStreak, nextTrophy } = state;

  const nextTaskHead =
    nextTask.nextThreshold != null
      ? `${metrics.totalTasksCompleted} / ${nextTask.nextThreshold} tasks`
      : 'Task streak complete';
  const nextTaskSub =
    nextTask.nextThreshold != null
      ? 'Total completed tasks toward the next sticker'
      : 'You have reached the highest task-count sticker tier.';

  const nextStreakHead =
    nextStreak.nextThreshold != null
      ? `${metrics.streakLongest} / ${nextStreak.nextThreshold} day best`
      : 'Streak stickers complete';
  const nextStreakSub =
    nextStreak.nextThreshold != null
      ? 'Longest streak ever (updates when you hold full completion days)'
      : 'Keep the habit — more rewards may arrive in updates.';

  const nextTrophyDef = nextTrophy.def;
  const nextTrophyHead = nextTrophyDef
    ? nextTrophyDef.title
    : 'All trophies earned';
  const nextTrophySub = nextTrophyDef
    ? nextTrophyDef.criteria
    : 'Outstanding discipline.';
  const nextTrophyProgress = nextTrophyDef?.minStickersUnlocked != null
    ? Math.min(1, state.stickerUnlockedCount / nextTrophyDef.minStickersUnlocked)
    : nextTrophy.progress;

  const lockedStickerPreview = lockedStickers.slice(0, 14);
  const lockedStickerExtra = Math.max(0, lockedStickers.length - lockedStickerPreview.length);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.tabActive} />
        }
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: palette.text }]}>Achievements</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Stickers for momentum. Trophies for the long game.
          </Text>
        </View>

        <View style={[styles.summary, { backgroundColor: palette.surface, borderColor: palette.border }, lift]}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryCell}>
              <Text style={[styles.summaryValue, { color: palette.text }]}>
                {state.trophyUnlockedCount}/{state.trophyTotal}
              </Text>
              <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>TROPHIES</Text>
            </View>
            <View style={[styles.summaryDivider, { backgroundColor: palette.border }]} />
            <View style={styles.summaryCell}>
              <Text style={[styles.summaryValue, { color: palette.text }]}>
                {state.stickerUnlockedCount}/{state.stickerTotal}
              </Text>
              <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>STICKERS</Text>
            </View>
          </View>
          <Text style={[styles.summaryMicro, { color: palette.textSecondary }]}>
            {metrics.totalTasksCompleted} tasks · {metrics.streakLongest}d best streak · {metrics.streakCurrent}d current
          </Text>
        </View>

        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>TROPHY SHELF</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.trophyScroll}
        >
          {trophyRow.map(({ def, unlocked, unlockedAtISO }) => {
            const accent = trophyAccent(def.tier);
            return (
              <View
                key={def.id}
                style={[
                  styles.trophyCard,
                  {
                    borderColor: unlocked ? accent : palette.border,
                    backgroundColor: unlocked ? palette.card : palette.surface,
                    opacity: unlocked ? 1 : 0.55,
                  },
                  lift,
                ]}
              >
                <Text style={styles.trophyEmoji}>{unlocked ? '🏆' : '⬚'}</Text>
                <Text style={[styles.trophyTitle, { color: palette.text }]} numberOfLines={2}>
                  {def.title}
                </Text>
                <Text style={[styles.trophyTier, { color: unlocked ? accent : palette.textMuted }]}>{def.tier}</Text>
                {unlocked && (
                  <Text style={[styles.trophyDate, { color: palette.textSecondary }]}>
                    {formatUnlockedDate(unlockedAtISO) ?? 'Unlocked'}
                  </Text>
                )}
              </View>
            );
          })}
        </ScrollView>

        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>NEXT UP</Text>
        <View style={styles.milestoneGrid}>
          <MilestoneCard
            label="Tasks"
            headline={nextTaskHead}
            sub={nextTaskSub}
            progress={nextTask.progress}
            palette={palette}
            isDark={isDark}
          />
          <MilestoneCard
            label="Streak"
            headline={nextStreakHead}
            sub={nextStreakSub}
            progress={nextStreak.progress}
            palette={palette}
            isDark={isDark}
          />
          <MilestoneCard
            label="Trophy"
            headline={nextTrophyHead}
            sub={nextTrophySub}
            progress={nextTrophyProgress}
            palette={palette}
            isDark={isDark}
          />
        </View>

        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>STICKER COLLECTION</Text>
        <View style={styles.stickerGrid}>
          {stickers.map(({ def, unlocked, unlockedAtISO }) => (
            <View
              key={def.id}
              style={[
                styles.stickerCell,
                {
                  backgroundColor: unlocked ? palette.card : palette.surface,
                  borderColor: unlocked ? palette.borderLight : palette.border,
                },
                unlocked && lift,
              ]}
            >
              <Text style={[styles.stickerEmoji, { opacity: unlocked ? 1 : 0.35 }]}>{def.emoji}</Text>
              <Text style={[styles.stickerTitle, { color: unlocked ? palette.text : palette.textMuted }]} numberOfLines={2}>
                {def.title}
              </Text>
              <Text style={[styles.stickerSub, { color: palette.textSecondary }]} numberOfLines={1}>
                {def.subtitle}
              </Text>
              {!unlocked ? (
                <Text style={[styles.stickerHint, { color: palette.textMuted }]} numberOfLines={2}>
                  {def.criteria}
                </Text>
              ) : (
                <Text style={[styles.stickerDate, { color: palette.textSecondary }]}>
                  {formatUnlockedDate(unlockedAtISO) ?? 'Earned'}
                </Text>
              )}
            </View>
          ))}
        </View>

        {(lockedTrophies.length > 0 || lockedStickerPreview.length > 0) && (
          <>
            <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>STILL TO EARN</Text>
            <View style={[styles.lockedBlock, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              {lockedTrophies.map(({ def }) => (
                <View key={def.id} style={styles.lockedRow}>
                  <Text style={[styles.lockedTitle, { color: palette.text }]}>{def.title}</Text>
                  <Text style={[styles.lockedCriteria, { color: palette.textSecondary }]}>{def.criteria}</Text>
                </View>
              ))}
              {lockedStickerPreview.map(({ def }) => (
                <View key={def.id} style={styles.lockedRow}>
                  <Text style={[styles.lockedTitle, { color: palette.text }]}>{def.title}</Text>
                  <Text style={[styles.lockedCriteria, { color: palette.textSecondary }]}>{def.criteria}</Text>
                </View>
              ))}
              {lockedStickerExtra > 0 && (
                <Text style={[styles.lockedMore, { color: palette.textMuted }]}>
                  + {lockedStickerExtra} more sticker{lockedStickerExtra === 1 ? '' : 's'} locked
                </Text>
              )}
            </View>
          </>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: 40 },
  header: { marginBottom: spacing.section },
  title: { ...typography.h1 },
  subtitle: { ...typography.body, marginTop: spacing.sm },
  summary: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    marginBottom: spacing.section,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center' },
  summaryCell: { flex: 1, alignItems: 'center' },
  summaryDivider: { width: 1, height: 36 },
  summaryValue: { ...typography.h2 },
  summaryLabel: { ...typography.label, marginTop: spacing.xs },
  summaryMicro: { ...typography.caption, marginTop: spacing.md, textAlign: 'center' },
  sectionLabel: { ...typography.label, marginBottom: spacing.sm, letterSpacing: 1 },
  trophyScroll: { gap: spacing.md, paddingBottom: spacing.md },
  trophyCard: {
    width: 118,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    padding: spacing.md,
    minHeight: 132,
  },
  trophyEmoji: { fontSize: 28, marginBottom: 6 },
  trophyTitle: { ...typography.bodyStrong, fontSize: 14 },
  trophyTier: { ...typography.caption, textTransform: 'uppercase', marginTop: 4 },
  trophyDate: { ...typography.caption, marginTop: 6 },
  milestoneGrid: { gap: spacing.md, marginBottom: spacing.section },
  milestoneCard: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  milestoneLabel: { ...typography.label, marginBottom: spacing.xs },
  milestoneHeadline: { ...typography.bodyStrong },
  milestoneSub: { ...typography.caption, marginTop: spacing.xs, marginBottom: spacing.sm },
  progressTrack: { height: 4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  stickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.section,
  },
  stickerCell: {
    width: '31%',
    flexGrow: 1,
    maxWidth: '33.33%',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.sm,
    minHeight: 120,
  },
  stickerEmoji: { fontSize: 22, marginBottom: 4 },
  stickerTitle: { ...typography.caption, fontWeight: '600' },
  stickerSub: { ...typography.caption, marginTop: 2 },
  stickerHint: { ...typography.caption, marginTop: 6, fontSize: 10, lineHeight: 13 },
  stickerDate: { ...typography.caption, marginTop: 6, fontSize: 10 },
  lockedBlock: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md,
    marginBottom: spacing.section,
  },
  lockedRow: { gap: 4 },
  lockedTitle: { ...typography.bodyStrong },
  lockedCriteria: { ...typography.caption },
  lockedMore: { ...typography.caption, marginTop: spacing.xs },
  bottomSpacer: { height: spacing.xxl },
});
