import { type ViewStyle } from 'react-native';
import type { Task, TaskPriority } from '@/shared/data/mock';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { TaskChecklistRow } from '@/features/dashboard/components/TaskChecklistRow';

interface TaskCardProps {
  task: Task;
  onToggle?: (task: Task) => void;
  onDelete?: (task: Task) => void;
  onChangePriority?: (task: Task, p: TaskPriority) => void;
  style?: ViewStyle;
  palette?: AppearancePalette;
  isDark?: boolean;
  accentColor?: string;
}

/** Checklist row — feature-specific surface (not a generic card). */
export function TaskCard({
  task,
  onToggle,
  onDelete,
  onChangePriority,
  style,
  palette,
  isDark = true,
  accentColor = '#22c55e',
}: TaskCardProps) {
  if (!palette) {
    return null;
  }
  return (
    <TaskChecklistRow
      task={task}
      onToggle={onToggle}
      onDelete={onDelete}
      onChangePriority={onChangePriority}
      style={style}
      palette={palette}
      isDark={isDark}
      accentColor={accentColor}
    />
  );
}
