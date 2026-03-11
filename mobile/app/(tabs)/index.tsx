import React from 'react';
import { ScrollView, View, Text, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { PrimaryButton, SecondaryButton } from '@/components/buttons';
import { StatCard, TaskCard, BullyMessageCard, TodayProgressCard } from '@/components/cards';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { theme } from '@/lib/theme';
import { getModeById } from '@/data/modes';
import { MOCK_STREAK } from '@/data/mock';
import { getTodayLabel } from '@/lib/utils';
import { getBullyMessageForDay } from '@/lib/bullyEngine';
import { useStoredPreferences } from '@/hooks/useStoredPreferences';
import { useTodayTasks } from '@/hooks/useTodayTasks';

const { colors, spacing, typography, borderRadius, cardShadow } = theme;

const MODE_ICON_MAP: Record<string, React.ComponentProps<typeof MaterialIcons>['name']> = {
  fitness: 'fitness-center',
  'attach-money': 'attach-money',
  school: 'school',
  schedule: 'schedule',
  psychology: 'psychology',
};

export default function HomeScreen() {
  const router = useRouter();
  const scrollRef = React.useRef<ScrollView>(null);
  const tasksSectionY = React.useRef(0);
  const { selectedModeId, bullyIntensity, isLoading } = useStoredPreferences();
  const { tasks, summary, toggleTask, isLoading: tasksLoading } = useTodayTasks();
  const mode = getModeById(selectedModeId);
  const rate = summary.completionRate;

  const bullyOutput = React.useMemo(
    () =>
      getBullyMessageForDay({
        modeId: selectedModeId,
        intensity: bullyIntensity,
        currentStreak: MOCK_STREAK.current,
        completedToday: summary.completed,
        totalToday: summary.total,
      }),
    [
      selectedModeId,
      bullyIntensity,
      summary.completed,
      summary.total,
      MOCK_STREAK.current,
    ]
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>Hey.</Text>
          <Text style={styles.tagline}>No excuses today.</Text>
          <Text style={styles.date}>{getTodayLabel()}</Text>
        </View>

        {/* Focus mode */}
        {mode && (
          <Pressable
            style={({ pressed }) => [
              styles.modeCard,
              { borderColor: mode.color },
              pressed && styles.pressed,
            ]}
            onPress={() => router.push('/modes')}
          >
            <View style={[styles.modeIconWrap, { backgroundColor: mode.color + '22' }]}>
              <MaterialIcons
                name={MODE_ICON_MAP[mode.icon] ?? 'circle'}
                size={24}
                color={mode.color}
              />
            </View>
            <View style={styles.modeText}>
              <Text style={styles.modeLabel}>FOCUS MODE</Text>
              <Text style={[styles.modeTitle, { color: mode.color }]}>{mode.title}</Text>
              <Text style={styles.modeDesc}>{mode.shortDescription}</Text>
            </View>
            <MaterialIcons name="chevron-right" size={20} color={colors.textMuted} />
          </Pressable>
        )}

        {/* Stats row */}
        <View style={styles.statsRow}>
          <StatCard
            label="STREAK"
            value={MOCK_STREAK.current}
            subtitle={`Longest: ${MOCK_STREAK.longest}`}
            accentColor={colors.accent}
            style={styles.statCard}
          />
          <TodayProgressCard
            completed={summary.completed}
            total={summary.total}
            style={styles.statCard}
          />
        </View>

        {/* Bully message */}
        <BullyMessageCard
          message={bullyOutput.message}
          accentColor={mode?.color}
          style={styles.bullyCard}
        />

        {/* Today's tasks */}
        <View
          style={styles.section}
          onLayout={(e) => {
            tasksSectionY.current = e.nativeEvent.layout.y;
          }}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>TODAY'S TASKS</Text>
            <Text style={styles.sectionMeta}>
              {summary.completed}/{summary.total} completed
            </Text>
          </View>
          <ProgressBar
            progress={rate}
            fillColor={rate >= 100 ? colors.success : colors.accent}
            style={styles.sectionBar}
          />
          {tasksLoading ? (
            <View style={styles.tasksLoading}>
              <ActivityIndicator size="small" color={colors.accent} />
              <Text style={styles.tasksLoadingText}>Loading tasks…</Text>
            </View>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onToggle={toggleTask}
                style={styles.taskCard}
              />
            ))
          )}
        </View>

        {/* Quick actions */}
        <View style={styles.actions}>
          <PrimaryButton
            title="Check in"
            onPress={() => {
              scrollRef.current?.scrollTo({
                y: tasksSectionY.current - 24,
                animated: true,
              });
            }}
            style={styles.primaryAction}
          />
          <View style={styles.secondaryRow}>
            <SecondaryButton
              title="View progress"
              onPress={() => router.push('/(tabs)/progress')}
              style={styles.secondaryAction}
            />
            <SecondaryButton
              title="Change mode"
              onPress={() => router.push('/modes')}
              style={styles.secondaryAction}
            />
          </View>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  loadingText: { ...typography.body, color: colors.textMuted },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: 40 },
  pressed: { opacity: 0.92 },

  header: { marginBottom: spacing.section },
  greeting: {
    ...typography.hero,
    color: colors.text,
  },
  tagline: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  date: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
  },

  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.section,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
    ...cardShadow,
  },
  modeIconWrap: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeText: { flex: 1 },
  modeLabel: { ...typography.label, color: colors.textMuted, marginBottom: 4 },
  modeTitle: { ...typography.h3, marginBottom: 4 },
  modeDesc: { ...typography.caption, color: colors.textSecondary },

  statsRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.section },
  statCard: { flex: 1 },

  bullyCard: { marginBottom: spacing.section },

  section: { marginBottom: spacing.section },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.sm,
  },
  sectionTitle: { ...typography.label, color: colors.textMuted },
  sectionMeta: { ...typography.captionStrong, color: colors.textSecondary },
  sectionBar: { marginBottom: spacing.md },
  tasksLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  tasksLoadingText: { ...typography.caption, color: colors.textMuted },
  taskCard: { marginBottom: spacing.sm },

  actions: { gap: spacing.md },
  primaryAction: {},
  secondaryRow: { flexDirection: 'row', gap: spacing.md },
  secondaryAction: { flex: 1 },

  bottomSpacer: { height: spacing.xxl },
});
