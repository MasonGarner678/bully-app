import { View, Text, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { darkPalette } from '@/shared/theme/appearancePalette';

const { colors, spacing, typography } = theme;

export interface FinanceTransactionRowProps {
  amount: number;
  categoryLabel: string;
  title: string;
  dateStr: string;
  tag?: string | null;
  merchant?: string | null;
  /** manual = user entry; bank = synced pipeline */
  sourceType?: 'manual' | 'bank' | null;
  onPress?: () => void;
  onSwipeDelete?: () => void;
  style?: ViewStyle;
  palette?: AppearancePalette;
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
  merchant,
  sourceType,
  onPress,
  style,
  palette: paletteProp,
}: Omit<FinanceTransactionRowProps, 'onSwipeDelete'>) {
  const p = paletteProp ?? darkPalette;
  const tagMuted = p.border;

  const body = (
    <View
      style={[
        styles.row,
        {
          borderBottomColor: p.border,
          backgroundColor: 'transparent',
        },
        style,
      ]}
    >
      <View style={styles.tagCol}>
        {tag ? (
          <View style={[styles.dot, { backgroundColor: tagDotColor(tag) }]} />
        ) : (
          <View style={[styles.dotMuted, { backgroundColor: tagMuted }]} />
        )}
      </View>
      <View style={styles.left}>
        <Text style={[styles.amount, { color: p.text }]}>{money(amount)}</Text>
        <Text style={[styles.title, { color: p.textSecondary }]} numberOfLines={1}>
          {title || categoryLabel}
        </Text>
        <Text style={[styles.meta, { color: p.textMuted }]} numberOfLines={2}>
          {categoryLabel}
          {tag ? ` · ${tag}` : ''}
          {merchant?.trim() ? ` · ${merchant.trim()}` : ''}
          {sourceType === 'bank' ? ' · bank' : ''}
        </Text>
      </View>
      <Text style={[styles.date, { color: p.textMuted }]}>{formatDate(dateStr)}</Text>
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
  merchant,
  sourceType,
  onPress,
  onSwipeDelete,
  style,
  palette,
}: FinanceTransactionRowProps) {
  const p = palette ?? darkPalette;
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
          merchant={merchant}
          sourceType={sourceType}
          onPress={onPress}
          style={style}
          palette={p}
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
      merchant={merchant}
      sourceType={sourceType}
      onPress={onPress}
      style={style}
      palette={p}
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
  },
  left: { flex: 1, marginRight: spacing.md },
  amount: { ...typography.bodyStrong },
  title: { ...typography.caption, marginTop: 2 },
  meta: { ...typography.caption, marginTop: 2 },
  date: { ...typography.captionStrong },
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
