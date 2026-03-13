import { View, Text, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';
import type { Task } from '@/data/mock';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface TaskCardProps {
  task: Task;
  onToggle?: (task: Task) => void;
  onDelete?: (task: Task) => void;
  style?: ViewStyle;
}

export function TaskCard({ task, onToggle, onDelete, style }: TaskCardProps) {
  const renderRightActions = () => (
    <View style={styles.actionContainer}>
      <View style={styles.completePill}>
        <Text style={styles.actionLabel}>{task.completed ? 'Undo' : 'Complete'}</Text>
      </View>
    </View>
  );

  return (
    <Swipeable
      renderRightActions={renderRightActions}
      onSwipeableRightOpen={() => onToggle?.(task)}
    >
      <Pressable
        onPress={() => onToggle?.(task)}
        style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.completed }}
      >
        <View style={[styles.indicator, task.completed && styles.indicatorCompleted]} />
        <View style={styles.content}>
          <Text style={[styles.title, task.completed && styles.titleCompleted]} numberOfLines={1}>
            {task.title}
          </Text>
          <Text style={styles.meta}>
            {task.difficulty} · {task.mode}
          </Text>
        </View>
        {onDelete && (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onDelete(task);
            }}
            hitSlop={12}
            style={styles.deleteWrap}
            accessibilityLabel="Delete task"
          >
            <MaterialIcons name="delete-outline" size={20} color={colors.textMuted} />
          </Pressable>
        )}
      </Pressable>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    paddingVertical: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
    ...cardShadow,
  },
  pressed: { opacity: 0.92 },
  actionContainer: {
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  completePill: {
    marginRight: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.success,
  },
  actionLabel: {
    ...typography.captionStrong,
    color: colors.text,
  },
  indicator: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    borderColor: colors.borderLight,
    backgroundColor: 'transparent',
  },
  indicatorCompleted: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  content: { flex: 1 },
  deleteWrap: {
    paddingLeft: spacing.sm,
    justifyContent: 'center',
  },
  title: {
    ...typography.bodyStrong,
    color: colors.text,
  },
  titleCompleted: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 4,
  },
});
