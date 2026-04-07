import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface FinanceStreakWidgetProps {
  current: number;
  best: number;
  lastCheckInDate: string | null;
  accentColor: string;
  compact?: boolean;
}

function formatLast(d: string | null): string {
  if (!d) return 'Never';
  const [y, m, day] = d.split('-').map(Number);
  if (!y || !m || !day) return d;
  const date = new Date(y, m - 1, day);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function FinanceStreakWidget({
  current,
  best,
  lastCheckInDate,
  accentColor,
  compact,
}: FinanceStreakWidgetProps) {
  return (
    <View style={[styles.wrap, compact && styles.wrapCompact, cardShadow]}>
      <View style={[styles.iconCircle, { backgroundColor: `${accentColor}22` }]}>
        <MaterialIcons name="local-fire-department" size={compact ? 20 : 24} color={accentColor} />
      </View>
      <View style={styles.textCol}>
        <Text style={[styles.label, { color: accentColor }]}>FINANCE STREAK</Text>
        <Text style={styles.value}>
          {current} day{current === 1 ? '' : 's'}
          <Text style={styles.meta}> · best {best}</Text>
        </Text>
        {!compact && (
          <Text style={styles.sub}>Last check-in {formatLast(lastCheckInDate)}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  wrapCompact: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: { flex: 1 },
  label: { ...typography.label, marginBottom: 2 },
  value: { ...typography.bodyStrong, color: colors.text },
  meta: { ...typography.caption, color: colors.textMuted, fontWeight: '400' },
  sub: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
});
