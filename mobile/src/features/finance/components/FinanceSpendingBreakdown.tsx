/**
 * FinanceSpendingBreakdown — category breakdown with category share bars.
 *
 * Rebuilt on `@/components/primitives` + `@/theme`. Prop contract preserved.
 * TODO: Category pie chart and tap-to-drill-down.
 */
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppCard, ProgressBar } from '@/components/primitives';
import type { ExpenseEntry } from '@/features/finance/types/finance';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { useTheme } from '@/theme';

type Props = {
  expenses: ExpenseEntry[];
  categoryLabel: (id: string) => string;
  accentColor: string;
  palette: AppearancePalette;
};

function money(n: number): string {
  return n.toLocaleString(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

export function FinanceSpendingBreakdown({
  expenses,
  categoryLabel,
  accentColor,
}: Props) {
  const theme = useTheme();
  const { rows, total } = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of expenses) {
      map.set(e.categoryId, (map.get(e.categoryId) ?? 0) + e.amount);
    }
    const sorted = [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id, t]) => ({ id, total: t, label: categoryLabel(id) }));
    const sum = sorted.reduce((acc, r) => acc + r.total, 0);
    return { rows: sorted, total: sum };
  }, [expenses, categoryLabel]);

  if (rows.length === 0) {
    return (
      <AppCard variant="default">
        <Text
          style={[
            theme.typography.bodyStrong,
            { color: theme.colors.text },
          ]}
        >
          No expenses to break down yet.
        </Text>
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textMuted, marginTop: 4 },
          ]}
        >
          Log one. Discipline starts with the receipt.
        </Text>
      </AppCard>
    );
  }

  const top = rows[0]?.total ?? 0;

  return (
    <AppCard
      variant="default"
      title="Where it went"
      subtitle={`${rows.length} categor${rows.length === 1 ? 'y' : 'ies'} · ${money(total)}`}
    >
      <View style={styles.list}>
        {rows.map((r, idx) => {
          const share = total > 0 ? Math.round((r.total / total) * 100) : 0;
          const isTop = idx === 0;
          return (
            <View key={r.id} style={styles.row}>
              <View style={styles.rowHeader}>
                <View style={styles.labelGroup}>
                  <View
                    style={[
                      styles.bullet,
                      {
                        backgroundColor: isTop ? accentColor : theme.colors.borderLight,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      theme.typography.bodyStrong,
                      { color: theme.colors.text },
                    ]}
                    numberOfLines={1}
                  >
                    {r.label}
                  </Text>
                </View>
                <View style={styles.valGroup}>
                  <Text
                    style={[
                      theme.typography.bodyStrong,
                      {
                        color: isTop ? accentColor : theme.colors.text,
                        fontVariant: ['tabular-nums'],
                      },
                    ]}
                  >
                    {money(r.total)}
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textMuted },
                    ]}
                  >
                    {share}%
                  </Text>
                </View>
              </View>
              <ProgressBar
                value={r.total}
                max={Math.max(1, top)}
                color={isTop ? accentColor : theme.colors.accentSecondary}
                trackColor={theme.colors.border}
                height={6}
                animated
              />
            </View>
          );
        })}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 14,
  },
  row: {
    gap: 6,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  labelGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  valGroup: {
    alignItems: 'flex-end',
  },
  bullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});

export default FinanceSpendingBreakdown;
