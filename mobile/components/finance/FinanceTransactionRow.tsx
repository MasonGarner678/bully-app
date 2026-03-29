import { View, Text, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { theme } from '@/lib/theme';

const { colors, spacing, borderRadius, typography } = theme;

export interface FinanceTransactionRowProps {
  amount: number;
  categoryLabel: string;
  title: string;
  dateStr: string;
  tag?: string | null;
  onPress?: () => void;
  onSwipeDelete?: () => void;
  style?: ViewStyle;
}

function money(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
}

function formatDate(isoDay: string): string {
  const [y, m, d] = isoDay.split('-').map(Number);
  if (!y || !m || !d) return isoDay;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function tagDotColor(tag: string | null | undefined): string {
  if (tag === 'need') return colors.success;
  if (tag === 'want' || tag === 'impulse') return colors.error;
  return colors.textMuted;
}

function RowInner({
  amount,
  categoryLabel,
  title,
  dateStr,
  tag,
  onPress,
  style,
}: Omit<FinanceTransactionRowProps, 'onSwipeDelete'>) {
  const body = (
    <View style={[styles.row, style]}>
      <View style={styles.tagCol}>
        {tag ? (
          <View style={[styles.dot, { backgroundColor: tagDotColor(tag) }]} />
        ) : (
          <View style={styles.dotMuted} />
        )}
      </View>
      <View style={styles.left}>
        <Text style={styles.amount}>{money(amount)}</Text>
        <Text style={styles.title} numberOfLines={1}>
          {title || categoryLabel}
        </Text>
        <Text style={styles.meta}>
          {categoryLabel}
          {tag ? ` · ${tag}` : ''}
        </Text>
      </View>
      <Text style={styles.date}>{formatDate(dateStr)}</Text>
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [pressed && styles.pressed]}>
        {body}
      </Pressable>
    );
  }

  return body;
}

export function FinanceTransactionRow({
  amount,
  categoryLabel,
  title,
  dateStr,
  tag,
  onPress,
  onSwipeDelete,
  style,
}: FinanceTransactionRowProps) {
  if (onSwipeDelete) {
    return (
      <Swipeable
        overshootRight={false}
        renderRightActions={() => (
          <Pressable style={styles.deleteAction} onPress={onSwipeDelete}>
            <Text style={styles.deleteLabel}>Delete</Text>
          </Pressable>
        )}
      >
        <RowInner
          amount={amount}
          categoryLabel={categoryLabel}
          title={title}
          dateStr={dateStr}
          tag={tag}
          onPress={onPress}
          style={style}
        />
      </Swipeable>
    );
  }

  return (
    <RowInner
      amount={amount}
      categoryLabel={categoryLabel}
      title={title}
      dateStr={dateStr}
      tag={tag}
      onPress={onPress}
      style={style}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.lg,
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  pressed: { opacity: 0.85 },
  tagCol: {
    width: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotMuted: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.surface,
  },
  left: { flex: 1, marginRight: spacing.md },
  amount: { ...typography.bodyStrong, color: colors.text },
  title: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  date: { ...typography.captionStrong, color: colors.textMuted },
  deleteAction: {
    backgroundColor: colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    minHeight: 52,
    marginBottom: 1,
  },
  deleteLabel: { ...typography.captionStrong, color: colors.text },
});
