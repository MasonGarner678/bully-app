import { useCallback, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { StatCard } from '@/shared/ui/cards';
import { DisciplineScoreWeekBars } from '@/features/streaks/components/DisciplineScoreWeekBars';
import { theme } from '@/shared/theme/theme';
import { getModeById } from '@/shared/data/modes';
import { useStoredPreferences } from '@/features/auth/hooks/useStoredPreferences';
import { useStreak } from '@/features/streaks/hooks/useStreak';
import { useTodayTasks } from '@/features/dashboard/hooks/useTodayTasks';
import { useFinance } from '@/features/finance/hooks/useFinance';
import { useDisciplineScore } from '@/features/streaks/hooks/useDisciplineScore';
import { useAppearance } from '@/shared/contexts/AppearanceContext';
import { getCardShadow } from '@/shared/theme/cardElevation';
import { checkSubscription } from '@/features/plus/services/plusService';

const { colors, spacing, typography, borderRadius } = theme;

export default function ProgressScreen() {
  const router = useRouter();
  const { palette, isDark } = useAppearance();
  const { selectedModeId } = useStoredPreferences();
  const [isPlus, setIsPlus] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void checkSubscription().then((s) => setIsPlus(s.isPlus));
    }, [])
  );
  const mode = getModeById(selectedModeId ?? undefined);
  const accent = mode?.primaryColor ?? mode?.color ?? colors.accent;
  const { streak } = useStreak();
  const { summary } = useTodayTasks(selectedModeId ?? null);
  const rate = summary.completionRate;
  const { state: financeState } = useFinance();
  const disciplineActivityKey = `${summary.completed}|${summary.total}|progress`;
  const {
    result: discipline,
    weeklyAverage: disciplineWeekAvg,
    checkedInToday,
    isLoading: disciplineLoading,
    last7Days,
  } = useDisciplineScore(financeState, disciplineActivityKey);

  const chartLift = getCardShadow(isDark);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <ScrollView
        style={[styles.scroll, { backgroundColor: palette.background }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: palette.text }]}>Progress</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Results don&apos;t care how you feel.
          </Text>
        </View>

        <View style={styles.cards}>
          <StatCard
            label="Current streak"
            value={streak.current}
            subtitle="days in a row"
            accentColor={accent}
            palette={palette}
            isDark={isDark}
          />
          <StatCard
            label="Longest streak"
            value={streak.longest}
            subtitle="your best run"
            palette={palette}
            isDark={isDark}
          />
          <StatCard
            label="Today's completion"
            value={`${rate}%`}
            subtitle={`${summary.completed} of ${summary.total} tasks`}
            palette={palette}
            isDark={isDark}
          />
          {!disciplineLoading && (
            <>
              <StatCard
                label="Discipline score"
                value={discipline.score}
                subtitle={discipline.statusLabel}
                accentColor={accent}
                palette={palette}
                isDark={isDark}
              />
              <StatCard
                label="Daily check-in"
                value={checkedInToday ? 'Done' : 'Open'}
                subtitle={checkedInToday ? 'Counted toward score' : 'Home → Check in'}
                accentColor={checkedInToday ? accent : undefined}
                palette={palette}
                isDark={isDark}
              />
              {disciplineWeekAvg != null && (
                <StatCard
                  label="7-day discipline avg"
                  value={disciplineWeekAvg}
                  subtitle="from saved daily scores"
                  palette={palette}
                  isDark={isDark}
                />
              )}
            </>
          )}
        </View>

        <View style={styles.chartBlock}>
          {!disciplineLoading && last7Days.length > 0 ? (
            <Pressable
              onPress={() => {
                if (!isPlus) router.push('/plus?trigger=analytics');
              }}
              style={styles.chartWrap}
              disabled={isPlus}
            >
              <View style={[!isPlus && styles.chartDimmed]}>
                <DisciplineScoreWeekBars
                  series={last7Days}
                  accentColor={accent}
                  palette={palette}
                  isDark={isDark}
                />
              </View>
              {!isPlus ? (
                <View style={[styles.plusOverlay, { backgroundColor: palette.background + 'E6' }]}>
                  <MaterialIcons name="lock" size={28} color={palette.tabActive} />
                  <Text style={[styles.plusOverlayTitle, { color: palette.text }]}>Deeper analytics</Text>
                  <Text style={[styles.plusOverlaySub, { color: palette.textSecondary }]}>
                    Plus — weekly trends, weak spots, full history
                  </Text>
                  <Text style={[styles.plusTap, { color: palette.tabActive }]}>Tap to unlock</Text>
                </View>
              ) : null}
            </Pressable>
          ) : (
            <>
              <Text style={[styles.chartLabel, { color: palette.textMuted }]}>WEEKLY OVERVIEW</Text>
              <View
                style={[
                  styles.chartPlaceholder,
                  { backgroundColor: palette.card, borderColor: palette.border },
                  chartLift,
                ]}
              >
                <Text style={[styles.chartPlaceholderText, { color: palette.textSecondary }]}>
                  {disciplineLoading ? 'Loading…' : 'Open the app a few days to see discipline history.'}
                </Text>
              </View>
            </>
          )}
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: 100 },
  header: { marginBottom: spacing.section },
  title: {
    ...typography.h1,
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  cards: { gap: spacing.md, marginBottom: spacing.section },
  chartBlock: { marginBottom: spacing.lg },
  chartWrap: { position: 'relative', borderRadius: borderRadius.lg, overflow: 'hidden' },
  chartDimmed: { opacity: 0.35 },
  plusOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  plusOverlayTitle: { ...typography.bodyStrong, fontSize: 17, marginTop: spacing.sm },
  plusOverlaySub: { ...typography.caption, textAlign: 'center', marginTop: spacing.xs, maxWidth: 260 },
  plusTap: { ...typography.caption, fontWeight: '700', marginTop: spacing.md },
  chartLabel: {
    ...typography.label,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  chartPlaceholder: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 160,
  },
  chartPlaceholderText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  bottomSpacer: { height: spacing.xxl },
});
