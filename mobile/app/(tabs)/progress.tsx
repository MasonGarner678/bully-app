import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatCard } from '@/components/cards';
import { DisciplineScoreWeekBars } from '@/components/discipline/DisciplineScoreWeekBars';
import { theme } from '@/lib/theme';
import { getModeById } from '@/data/modes';
import { useStoredPreferences } from '@/hooks/useStoredPreferences';
import { useStreak } from '@/hooks/useStreak';
import { useTodayTasks } from '@/hooks/useTodayTasks';
import { useFinance } from '@/hooks/useFinance';
import { useDisciplineScore } from '@/hooks/useDisciplineScore';

const { colors, spacing, typography, borderRadius, cardShadow } = theme;

export default function ProgressScreen() {
  const { selectedModeId } = useStoredPreferences();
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

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Progress</Text>
          <Text style={styles.subtitle}>Results don't care how you feel.</Text>
        </View>

        <View style={styles.cards}>
          <StatCard
            label="Current streak"
            value={streak.current}
            subtitle="days in a row"
            accentColor={colors.accent}
          />
          <StatCard
            label="Longest streak"
            value={streak.longest}
            subtitle="your best run"
          />
          <StatCard
            label="Today's completion"
            value={`${rate}%`}
            subtitle={`${summary.completed} of ${summary.total} tasks`}
          />
          {!disciplineLoading && (
            <>
              <StatCard
                label="Discipline score"
                value={discipline.score}
                subtitle={discipline.statusLabel}
                accentColor={accent}
              />
              <StatCard
                label="Daily check-in"
                value={checkedInToday ? 'Done' : 'Open'}
                subtitle={checkedInToday ? 'Counted toward score' : 'Home → Check in'}
                accentColor={checkedInToday ? accent : undefined}
              />
              {disciplineWeekAvg != null && (
                <StatCard
                  label="7-day discipline avg"
                  value={disciplineWeekAvg}
                  subtitle="from saved daily scores"
                />
              )}
            </>
          )}
        </View>

        <View style={styles.chartBlock}>
          {!disciplineLoading && last7Days.length > 0 ? (
            <DisciplineScoreWeekBars series={last7Days} accentColor={accent} />
          ) : (
            <>
              <Text style={styles.chartLabel}>WEEKLY OVERVIEW</Text>
              <View style={styles.chartPlaceholder}>
                <Text style={styles.chartPlaceholderText}>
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
  scrollContent: { padding: spacing.lg, paddingBottom: 40 },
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
    ...cardShadow,
  },
  chartPlaceholderText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  bottomSpacer: { height: spacing.xxl },
});
