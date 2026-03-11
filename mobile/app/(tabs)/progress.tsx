import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatCard } from '@/components/cards';
import { theme } from '@/lib/theme';
import { MOCK_STREAK } from '@/data/mock';
import { useTodayTasks } from '@/hooks/useTodayTasks';

const { colors, spacing, typography, borderRadius, cardShadow } = theme;

export default function ProgressScreen() {
  const { summary } = useTodayTasks();
  const rate = summary.completionRate;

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
            value={MOCK_STREAK.current}
            subtitle="days in a row"
            accentColor={colors.accent}
          />
          <StatCard
            label="Longest streak"
            value={MOCK_STREAK.longest}
            subtitle="your best run"
          />
          <StatCard
            label="Today's completion"
            value={`${rate}%`}
            subtitle={`${summary.completed} of ${summary.total} tasks`}
          />
        </View>

        <View style={styles.chartBlock}>
          <Text style={styles.chartLabel}>WEEKLY OVERVIEW</Text>
          <View style={styles.chartPlaceholder}>
            <Text style={styles.chartPlaceholderText}>Chart coming soon</Text>
          </View>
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
