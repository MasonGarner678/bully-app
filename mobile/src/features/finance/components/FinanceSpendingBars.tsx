import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import type { ExpenseEntry } from '@/features/finance/types/finance';
import { addDaysToDateStr } from '@/features/dashboard/services/taskDateUtils';

const { spacing, borderRadius, typography } = theme;

function sumByDay(expenses: ExpenseEntry[], dayStr: string): number {
  return expenses.filter((e) => e.date === dayStr).reduce((s, e) => s + e.amount, 0);
}

interface FinanceSpendingBarsProps {
  expenses: ExpenseEntry[];
  categoryLabel: (categoryId: string) => string;
  accentColor: string;
  palette: AppearancePalette;
}

/**
 * Simple hierarchy: last 7 days totals + top spending categories (current month).
 */
export function FinanceSpendingBars({
  expenses,
  categoryLabel,
  accentColor,
  palette,
}: FinanceSpendingBarsProps) {
  const today = new Date().toISOString().slice(0, 10);
  const last7: { label: string; amount: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDaysToDateStr(today, -i);
    const short = new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'narrow' });
    last7.push({ label: short, amount: sumByDay(expenses, d) });
  }
  const maxDay = Math.max(1, ...last7.map((x) => x.amount));

  const monthPrefix = today.slice(0, 7);
  const monthExpenses = expenses.filter((e) => e.date.startsWith(monthPrefix));
  const byCat = new Map<string, number>();
  for (const e of monthExpenses) {
    byCat.set(e.categoryId, (byCat.get(e.categoryId) ?? 0) + e.amount);
  }
  const topCats = Array.from(byCat.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxCat = Math.max(1, ...topCats.map(([, v]) => v));

  return (
    <View style={[styles.wrap, { borderColor: palette.border, backgroundColor: palette.surfaceElevated }]}>
      <Text style={[styles.sectionTitle, { color: accentColor }]}>SPENDING PULSE</Text>
      <Text style={[styles.sub, { color: palette.textSecondary }]}>Last 7 days</Text>
      <View style={styles.weekRow}>
        {last7.map((d) => {
          const barH = Math.max(4, Math.round((d.amount / maxDay) * 72));
          return (
            <View key={d.label} style={styles.dayCol}>
              <View style={styles.dayTrack}>
                <View
                  style={[
                    styles.dayBar,
                    {
                      height: barH,
                      backgroundColor: accentColor,
                      opacity: d.amount > 0 ? 0.9 : 0.12,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.dayLbl, { color: palette.textMuted }]}>{d.label}</Text>
            </View>
          );
        })}
      </View>
      <Text style={[styles.sub, { color: palette.textSecondary, marginTop: spacing.md }]}>
        Top categories (this month)
      </Text>
      {topCats.length === 0 ? (
        <Text style={[styles.empty, { color: palette.textMuted }]}>No spends logged yet.</Text>
      ) : (
        topCats.map(([id, amt]) => (
          <View key={id} style={styles.catRow}>
            <Text style={[styles.catName, { color: palette.text }]} numberOfLines={1}>
              {categoryLabel(id)}
            </Text>
            <View style={[styles.catTrack, { backgroundColor: palette.border }]}>
              <View
                style={[
                  styles.catFill,
                  {
                    width: `${Math.round((amt / maxCat) * 100)}%`,
                    backgroundColor: accentColor,
                  },
                ]}
              />
            </View>
            <Text style={[styles.catAmt, { color: palette.textSecondary }]}>
              {amt.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.lg,
  },
  sectionTitle: {
    ...typography.label,
    marginBottom: spacing.xs,
  },
  sub: {
    ...typography.caption,
    marginBottom: spacing.sm,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 96,
    gap: 4,
  },
  dayCol: {
    flex: 1,
    alignItems: 'center',
  },
  dayTrack: {
    height: 76,
    width: '80%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  dayBar: {
    width: '100%',
    borderRadius: borderRadius.sm,
  },
  dayLbl: {
    ...typography.caption,
    marginTop: 4,
  },
  catRow: {
    marginTop: spacing.sm,
    gap: 4,
  },
  catName: {
    ...typography.captionStrong,
  },
  catTrack: {
    height: 6,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  catFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  catAmt: {
    ...typography.caption,
    alignSelf: 'flex-end',
  },
  empty: {
    ...typography.caption,
    paddingVertical: spacing.sm,
  },
});
