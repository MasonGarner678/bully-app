import { View, Text, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '@/lib/theme';
import type { Task } from '@/data/mock';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface TaskCardProps {
  task: Task;
  onToggle?: (task: Task) => void;
  style?: ViewStyle;
}

export function TaskCard({ task, onToggle, style }: TaskCardProps) {
  return (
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
    </Pressable>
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
