/**
 * Achievements collection screen.
 *
 * Visualizes the read-only achievement catalog with locked/unlocked states
 * and partial progress, using the new theme primitives. All unlock logic is
 * still owned by `@/features/streaks/services/achievementSync` — this screen
 * only reads + presents.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Stack, useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppButton,
  AppCard,
  HeroStat,
  ProgressBar,
} from '@/components/primitives';
import {
  useAchievementsList,
  type AchievementUiItem,
} from '@/features/achievements/hooks/useAchievementsList';
import { useTheme } from '@/theme';

const CATEGORY_LABEL: Record<AchievementUiItem['category'], string> = {
  tasks: 'Tasks',
  streak: 'Streak',
  finance: 'Finance',
  gym: 'Gym',
  student: 'Student',
};

function nextAchievement(items: AchievementUiItem[]): AchievementUiItem | null {
  const locked = items.filter((i) => !i.unlocked);
  if (locked.length === 0) return null;
  // Closest to unlocking by remaining progress
  return [...locked].sort((a, b) => b.progress - a.progress)[0] ?? null;
}

export default function AchievementsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { items, unlockedCount, totalCount, loading } = useAchievementsList();

  const grouped = useMemo(() => {
    const map = new Map<AchievementUiItem['category'], AchievementUiItem[]>();
    for (const item of items) {
      const arr = map.get(item.category) ?? [];
      arr.push(item);
      map.set(item.category, arr);
    }
    return Array.from(map.entries());
  }, [items]);

  const next = useMemo(() => nextAchievement(items), [items]);
  const pct =
    totalCount === 0 ? 0 : Math.round((unlockedCount / totalCount) * 100);

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.colors.background }]}
      edges={['top']}
    >
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.headerRow}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityLabel="Go back"
          style={styles.backBtn}
        >
          <MaterialIcons name="chevron-left" size={28} color={theme.colors.text} />
        </Pressable>
        <Text
          style={[
            theme.typography.h2,
            { color: theme.colors.text, flex: 1 },
          ]}
        >
          Achievements
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* --- Hero summary card --- */}
        <AppCard variant="elevated" style={styles.heroCard}>
          <View style={styles.heroRow}>
            <HeroStat
              value={unlockedCount}
              suffix={`/${totalCount}`}
              label="UNLOCKED"
              sublabel={
                unlockedCount === 0
                  ? 'No badges yet. You gotta do something first.'
                  : unlockedCount === totalCount
                    ? 'Vault cleared. New badges coming.'
                    : 'Keep stacking. Lock the next one.'
              }
            />
          </View>
          <View style={styles.heroProgress}>
            <ProgressBar
              value={unlockedCount}
              max={Math.max(totalCount, 1)}
              showPercent
              label="Collection progress"
              animated
            />
          </View>
          {next ? (
            <View style={styles.nextRow}>
              <View style={styles.nextIconWrap}>
                <MaterialIcons
                  name={next.icon as React.ComponentProps<typeof MaterialIcons>['name']}
                  size={20}
                  color={theme.colors.accent}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    theme.typography.captionStrong,
                    { color: theme.colors.textMuted },
                  ]}
                >
                  NEXT UNLOCK
                </Text>
                <Text style={[theme.typography.bodyStrong, { color: theme.colors.text }]}>
                  {next.title}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {`${next.current}/${next.target} \u00b7 ${next.description}`}
                </Text>
              </View>
            </View>
          ) : null}
        </AppCard>

        {/* --- Empty state --- */}
        {!loading && items.length === 0 ? (
          <AppCard variant="default" style={styles.emptyCard}>
            <MaterialIcons
              name="emoji-events"
              size={28}
              color={theme.colors.textMuted}
            />
            <Text
              style={[
                theme.typography.bodyStrong,
                { color: theme.colors.text, marginTop: 6 },
              ]}
            >
              No badges yet. You gotta do something first.
            </Text>
            <Text
              style={[
                theme.typography.caption,
                {
                  color: theme.colors.textSecondary,
                  marginTop: 4,
                  textAlign: 'center',
                },
              ]}
            >
              Complete tasks, hold a streak, finish workouts. Rewards arrive on
              their own — you just provide reps.
            </Text>
          </AppCard>
        ) : null}

        {/* --- Loading state --- */}
        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={theme.colors.accent} />
          </View>
        ) : null}

        {/* --- Grouped category sections --- */}
        {!loading
          ? grouped.map(([category, list]) => (
              <View key={category} style={styles.groupBlock}>
                <Text
                  style={[
                    theme.typography.label,
                    { color: theme.colors.textMuted, marginBottom: 8 },
                  ]}
                >
                  {CATEGORY_LABEL[category] ?? category}
                </Text>
                {list.map((item) => (
                  <AchievementCard key={item.id} item={item} />
                ))}
              </View>
            ))
          : null}

        <View style={styles.footer}>
          <AppButton variant="secondary" onPress={() => router.back()}>
            Back to profile
          </AppButton>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function AchievementCard({ item }: { item: AchievementUiItem }) {
  const theme = useTheme();
  const iconName = item.icon as React.ComponentProps<typeof MaterialIcons>['name'];
  const accent = item.unlocked ? theme.colors.accent : theme.colors.textMuted;
  return (
    <AppCard
      variant={item.unlocked ? 'accent' : 'default'}
      style={styles.itemCard}
    >
      <View style={styles.itemRow}>
        <View
          style={[
            styles.iconBubble,
            {
              backgroundColor: item.unlocked
                ? `${theme.colors.accent}26`
                : theme.colors.surfaceElevated,
              borderColor: item.unlocked
                ? theme.colors.accent
                : theme.colors.borderLight,
            },
          ]}
        >
          <MaterialIcons
            name={item.unlocked ? iconName : 'lock'}
            size={24}
            color={accent}
          />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={styles.itemHeader}>
            <Text
              style={[
                theme.typography.bodyStrong,
                {
                  color: item.unlocked ? theme.colors.text : theme.colors.text,
                  flex: 1,
                },
              ]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            {item.unlocked ? (
              <Text
                style={[
                  theme.typography.label,
                  {
                    color: theme.colors.accent,
                    fontSize: 10,
                  },
                ]}
              >
                UNLOCKED
              </Text>
            ) : (
              <Text
                style={[
                  theme.typography.captionStrong,
                  { color: theme.colors.textMuted },
                ]}
              >
                {`${item.current}/${item.target}`}
              </Text>
            )}
          </View>
          <Text
            style={[
              theme.typography.caption,
              {
                color: item.unlocked
                  ? theme.colors.textSecondary
                  : theme.colors.textMuted,
              },
            ]}
            numberOfLines={2}
          >
            {item.unlocked ? item.unlockTaunt : item.lockedTaunt}
          </Text>
          {!item.unlocked ? (
            <View style={{ marginTop: 6 }}>
              <ProgressBar
                value={item.current}
                max={item.target}
                height={6}
                animated
              />
            </View>
          ) : null}
        </View>
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
    gap: 8,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 64,
    gap: 16,
  },
  heroCard: {
    gap: 12,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  heroProgress: {
    marginTop: 6,
  },
  nextRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(120,120,120,0.18)',
  },
  nextIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  loadingWrap: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  groupBlock: {
    gap: 8,
  },
  itemCard: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  iconBubble: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  footer: {
    marginTop: 8,
    paddingTop: 12,
  },
});
