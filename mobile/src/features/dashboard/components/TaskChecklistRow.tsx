import { View, Text, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import type { Task, TaskPriority, TaskRecurrence } from '@/shared/data/mock';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import * as Haptics from 'expo-haptics';

const { spacing, borderRadius, typography } = theme;

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  high: 'High',
  medium: 'Med',
  low: 'Low',
};

const REC_LABEL: Record<TaskRecurrence, string> = {
  none: '',
  daily: 'Daily',
  weekly: 'Weekly',
};

interface TaskChecklistRowProps {
  task: Task;
  onToggle?: (task: Task) => void;
  onDelete?: (task: Task) => void;
  onChangePriority?: (task: Task, p: TaskPriority) => void;
  style?: ViewStyle;
  palette: AppearancePalette;
  isDark?: boolean;
  accentColor: string;
}

export function TaskChecklistRow({
  task,
  onToggle,
  onDelete,
  onChangePriority,
  style,
  palette,
  isDark = true,
  accentColor,
}: TaskChecklistRowProps) {
  const overdue = !task.completed && task.sourceDate != null;
  const priority = task.priority ?? 'medium';
  const recurrence = task.recurrence ?? 'none';
  const recHint = REC_LABEL[recurrence];

  const cyclePriority = () => {
    if (!onChangePriority) return;
    const order: TaskPriority[] = ['low', 'medium', 'high'];
    const i = order.indexOf(priority);
    const next = order[(i + 1) % order.length];
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onChangePriority(task, next);
  };

  const renderRightActions = () => (
    <View style={styles.actionContainer}>
      <View style={[styles.completePill, { backgroundColor: isDark ? '#15803d' : '#22c55e' }]}>
        <Text style={styles.actionLabel}>{task.completed ? 'Undo' : 'Done'}</Text>
      </View>
    </View>
  );

  return (
    <Swipeable renderRightActions={renderRightActions} onSwipeableRightOpen={() => onToggle?.(task)}>
      <Pressable
        onPress={() => onToggle?.(task)}
        style={({ pressed }) => [
          styles.row,
          {
            borderColor: overdue ? `${accentColor}88` : palette.border,
            backgroundColor: palette.surfaceElevated,
          },
          overdue && styles.overdueGlow,
          pressed && styles.pressed,
          style,
        ]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.completed }}
      >
        <View style={[styles.accentBar, { backgroundColor: overdue ? accentColor : `${accentColor}55` }]} />
        <View
          style={[
            styles.checkbox,
            { borderColor: palette.border },
            task.completed && { backgroundColor: accentColor, borderColor: accentColor },
          ]}
        >
          {task.completed ? (
            <MaterialIcons name="check" size={14} color="#fafafa" />
          ) : null}
        </View>
        <View style={styles.body}>
          <Text
            style={[
              styles.title,
              { color: palette.text },
              task.completed && { color: palette.textMuted, textDecorationLine: 'line-through' },
            ]}
            numberOfLines={2}
          >
            {task.title}
          </Text>
          <View style={styles.metaRow}>
            {overdue ? (
              <Text style={[styles.overdueTag, { color: accentColor }]}>OVERDUE</Text>
            ) : null}
            <Text style={[styles.meta, { color: palette.textMuted }]}>
              {PRIORITY_LABEL[priority]}
              {recHint ? ` · ${recHint}` : ''}
            </Text>
          </View>
        </View>
        {onChangePriority ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              cyclePriority();
            }}
            hitSlop={10}
            style={[styles.prioBtn, { borderColor: `${accentColor}44` }]}
          >
            <MaterialIcons name="flag" size={16} color={accentColor} />
          </Pressable>
        ) : null}
        {onDelete ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onDelete(task);
            }}
            hitSlop={12}
            style={styles.deleteWrap}
          >
            <MaterialIcons name="delete-outline" size={20} color={palette.textMuted} />
          </Pressable>
        ) : null}
      </Pressable>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  overdueGlow: {
    borderWidth: 1.5,
  },
  accentBar: { width: 4, alignSelf: 'stretch' },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    marginLeft: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, paddingVertical: spacing.md, paddingHorizontal: spacing.sm },
  title: { ...typography.bodyStrong },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 4, flexWrap: 'wrap' },
  meta: { ...typography.caption },
  overdueTag: { ...typography.captionStrong, letterSpacing: 0.5 },
  prioBtn: {
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginRight: spacing.xs,
  },
  deleteWrap: { paddingRight: spacing.sm },
  pressed: { opacity: 0.92 },
  actionContainer: { justifyContent: 'center', alignItems: 'flex-end' },
  completePill: {
    marginRight: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
  },
  actionLabel: { ...typography.captionStrong, color: '#fafafa' },
});
