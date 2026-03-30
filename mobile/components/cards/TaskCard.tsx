import { View, Text, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';
import type { Task } from '@/data/mock';
import type { AppearancePalette } from '@/lib/appearancePalette';
import { ModeAccentCard } from '@/components/ui/ModeAccentCard';
import { hexToRgba } from '@/lib/colorUtils';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface TaskCardProps {
  task: Task;
  onToggle?: (task: Task) => void;
  onDelete?: (task: Task) => void;
  style?: ViewStyle;
  palette?: AppearancePalette;
  isDark?: boolean;
  accentColor?: string;
}

export function TaskCard({
  task,
  onToggle,
  onDelete,
  style,
  palette,
  isDark = true,
  accentColor = colors.accent,
}: TaskCardProps) {
  const metaColor = palette?.textMuted ?? colors.textMuted;
  const titleC = palette?.text ?? colors.text;
  const titleDone = palette?.textMuted ?? colors.textMuted;
  const borderC = palette?.borderLight ?? colors.borderLight;

  const renderRightActions = () => (
    <View style={styles.actionContainer}>
      <View
        style={[
          styles.completePill,
          { backgroundColor: isDark ? colors.success : hexToRgba(colors.success, 0.92) },
        ]}
      >
        <Text style={[styles.actionLabel, { color: '#fafafa' }]}>
          {task.completed ? 'Undo' : 'Complete'}
        </Text>
      </View>
    </View>
  );

  const themedChildren = (
    <Pressable
      onPress={() => onToggle?.(task)}
      style={({ pressed }) => [styles.cardInner, pressed && styles.pressed]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: task.completed }}
    >
      <View
        style={[
          styles.indicator,
          task.completed
            ? {
                backgroundColor: isDark ? colors.success : '#22c55e',
                borderColor: isDark ? colors.success : '#22c55e',
              }
            : { borderColor: borderC },
        ]}
      />
      <View style={styles.content}>
        <Text
          style={[
            styles.title,
            { color: titleC },
            task.completed && { color: titleDone, textDecorationLine: 'line-through' },
          ]}
          numberOfLines={1}
        >
          {task.title}
        </Text>
        <Text style={[styles.meta, { color: metaColor }]}>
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
          <MaterialIcons name="delete-outline" size={20} color={metaColor} />
        </Pressable>
      )}
    </Pressable>
  );

  const cardBody = palette ? (
    <ModeAccentCard palette={palette} accentColor={accentColor} isDark={isDark} style={style}>
      {themedChildren}
    </ModeAccentCard>
  ) : (
    <Pressable
      onPress={() => onToggle?.(task)}
      style={({ pressed }) => [styles.cardLegacy, pressed && styles.pressed, style]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: task.completed }}
    >
      <View style={[styles.indicator, task.completed && styles.indicatorCompletedLegacy]} />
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
  );

  return (
    <Swipeable
      renderRightActions={renderRightActions}
      onSwipeableRightOpen={() => onToggle?.(task)}
    >
      {cardBody}
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  cardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  cardLegacy: {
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
  },
  actionLabel: {
    ...typography.captionStrong,
  },
  indicator: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    backgroundColor: 'transparent',
  },
  indicatorCompletedLegacy: {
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
  },
  titleCompleted: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  meta: {
    ...typography.caption,
    marginTop: 4,
  },
});
