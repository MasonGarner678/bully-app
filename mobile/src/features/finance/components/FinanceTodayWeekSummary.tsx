import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';
import type { PaceLabel } from '@/features/finance/services/financeMetrics';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

function money(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

function paceTone(label: PaceLabel): string {
  switch (label) {
    case 'under control':
      return colors.success;
    case 'watch it':
      return colors.warning;
    default:
      return colors.error;
  }
}

interface FinanceTodayWeekSummaryProps {
  spentToday: number;
  spentWeek: number;
  topCategoryLabel: string | null;
  paceLabel: PaceLabel;
  accentColor: string;
}

export function FinanceTodayWeekSummary({
  spentToday,
  spentWeek,
  topCategoryLabel,
  paceLabel,
  accentColor,
}: FinanceTodayWeekSummaryProps) {
  const tone = paceTone(paceLabel);
  return (
    <View style={[styles.card, cardShadow]}>
      <Text style={[styles.sectionLabel, { color: accentColor }]}>SNAPSHOT</Text>
      <View style={styles.grid}>
        <View style={styles.cell}>
          <Text style={styles.cellLabel}>Today</Text>
          <Text style={styles.cellValue}>{money(spentToday)}</Text>
        </View>
        <View style={styles.cell}>
          <Text style={styles.cellLabel}>This week</Text>
          <Text style={styles.cellValue}>{money(spentWeek)}</Text>
        </View>
      </View>
      <View style={styles.row}>
        <Text style={styles.muted}>Top category (week)</Text>
        <Text style={styles.strong}>{topCategoryLabel ?? '—'}</Text>
      </View>
      <View style={[styles.badge, { borderColor: tone }]}>
        <Text style={[styles.badgeText, { color: tone }]}>{paceLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  sectionLabel: { ...typography.label },
  grid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  cell: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  cellLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 4 },
  cellValue: { ...typography.h3, color: colors.text },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  muted: { ...typography.caption, color: colors.textSecondary },
  strong: { ...typography.bodyStrong, color: colors.text },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  badgeText: { ...typography.captionStrong, textTransform: 'capitalize' },
});
