import { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import type { ExpenseEntry } from '@/features/finance/types/finance';
import { addDaysToDateStr } from '@/features/dashboard/services/taskDateUtils';
import { expensesInRange, sumAmounts, currentMonthPrefix } from '@/features/finance/services/financeMetrics';

const { spacing, borderRadius, typography } = theme;

type Scope = 'daily' | 'weekly';

interface FinanceSpendingBreakdownProps {
  expenses: ExpenseEntry[];
  categoryLabel: (categoryId: string) => string;
  accentColor: string;
  palette: AppearancePalette;
}

function sumByDay(expenses: ExpenseEntry[], dayStr: string): number {
  return expenses.filter((e) => e.date === dayStr).reduce((s, e) => s + e.amount, 0);
}

const DONUT_COLORS = ['#22c55e', '#3b82f6', '#a855f7', '#f97316', '#64748b'];

export function FinanceSpendingBreakdown({
  expenses,
  categoryLabel,
  accentColor,
  palette,
}: FinanceSpendingBreakdownProps) {
  const [scope, setScope] = useState<Scope>('daily');
  const today = new Date().toISOString().slice(0, 10);

  const bars = useMemo(() => {
    if (scope === 'daily') {
      const last7: { label: string; amount: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = addDaysToDateStr(today, -i);
        const short = new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'narrow' });
        last7.push({ label: short, amount: sumByDay(expenses, d) });
      }
      return last7;
    }
    const slices: { label: string; amount: number }[] = [];
    for (let w = 0; w < 4; w++) {
      const end = addDaysToDateStr(today, -w * 7);
      const start = addDaysToDateStr(end, -6);
      const amount = sumAmounts(expensesInRange(expenses, start, end));
      slices.push({ label: w === 0 ? 'Now' : `−${w}`, amount });
    }
    return slices;
  }, [expenses, scope, today]);

  const maxBar = Math.max(1, ...bars.map((b) => b.amount));

  const donut = useMemo(() => {
    const prefix = currentMonthPrefix();
    const monthExpenses = expenses.filter((e) => e.date.startsWith(prefix));
    const byCat = new Map<string, number>();
    for (const e of monthExpenses) {
      byCat.set(e.categoryId, (byCat.get(e.categoryId) ?? 0) + e.amount);
    }
    const top = Array.from(byCat.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const total = top.reduce((s, [, v]) => s + v, 0);
    return { top, total };
  }, [expenses]);

  return (
    <View style={[styles.wrap, { borderColor: palette.border, backgroundColor: palette.surfaceElevated }]}>
      <Text style={[styles.sectionTitle, { color: accentColor }]}>SPENDING BREAKDOWN</Text>
      <View style={styles.toggleRow}>
        {(['daily', 'weekly'] as const).map((k) => {
          const on = scope === k;
          return (
            <Pressable
              key={k}
              onPress={() => setScope(k)}
              style={[
                styles.toggleBtn,
                {
                  borderColor: on ? accentColor : palette.border,
                  backgroundColor: on ? `${accentColor}22` : palette.surface,
                },
              ]}
            >
              <Text style={[styles.toggleText, { color: on ? accentColor : palette.textMuted }]}>
                {k === 'daily' ? 'Daily (7d)' : 'Weekly'}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.weekRow}>
        {bars.map((d) => {
          const barH = Math.max(4, Math.round((d.amount / maxBar) * 72));
          return (
            <View key={d.label} style={styles.dayCol}>
              <View style={styles.dayTrack}>
                <View
                  style={[
                    styles.dayBar,
                    {
                      height: barH,
                      backgroundColor: accentColor,
                      opacity: d.amount > 0 ? 0.92 : 0.12,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.dayLbl, { color: palette.textMuted }]}>{d.label}</Text>
            </View>
          );
        })}
      </View>

      <Text style={[styles.sub, { color: palette.textSecondary }]}>Categories (this month)</Text>
      {donut.total <= 0 ? (
        <Text style={[styles.empty, { color: palette.textMuted }]}>No spends logged yet.</Text>
      ) : (
        <>
          <View style={styles.donutTrack}>
            {donut.top.map(([id, amt], i) => {
              const pct = (amt / donut.total) * 100;
              return (
                <View
                  key={id}
                  style={[
                    styles.donutSeg,
                    {
                      flex: Math.max(pct, 0.5),
                      backgroundColor: DONUT_COLORS[i % DONUT_COLORS.length],
                    },
                  ]}
                />
              );
            })}
          </View>
          {donut.top.map(([id, amt], i) => (
            <View key={id} style={styles.legendRow}>
              <View style={[styles.dot, { backgroundColor: DONUT_COLORS[i % DONUT_COLORS.length] }]} />
              <Text style={[styles.legendName, { color: palette.text }]} numberOfLines={1}>
                {categoryLabel(id)}
              </Text>
              <Text style={[styles.legendAmt, { color: palette.textSecondary }]}>
                {amt.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}
              </Text>
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    padding: spacing.lg,
  },
  sectionTitle: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    alignItems: 'center',
  },
  toggleText: { ...typography.captionStrong },
  sub: {
    ...typography.caption,
    marginTop: spacing.md,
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
  donutTrack: {
    flexDirection: 'row',
    height: 10,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  donutSeg: {
    height: '100%',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendName: { ...typography.captionStrong, flex: 1 },
  legendAmt: { ...typography.caption, fontVariant: ['tabular-nums'] },
  empty: {
    ...typography.caption,
    paddingVertical: spacing.sm,
  },
});
