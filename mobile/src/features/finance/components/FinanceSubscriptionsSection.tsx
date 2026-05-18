/**
 * FinanceSubscriptionsSection — recurring drain tracker.
 *
 * Rebuilt on `@/components/primitives` + `@/theme`. Prop contract preserved.
 * TODO: Renewal reminders + "cancel this" workflow (PLUS).
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppButton, AppCard } from '@/components/primitives';
import type { SubscriptionEntry } from '@/features/finance/types/finance';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { useTheme } from '@/theme';

type Props = {
  subscriptions: SubscriptionEntry[];
  accentColor: string;
  palette: AppearancePalette;
  isDark: boolean;
  onDelete: (id: string) => void | Promise<void>;
};

function money(n: number): string {
  return n.toLocaleString(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const target = new Date(`${dateStr}T12:00:00`);
  const diff = (target.getTime() - today.getTime()) / 86400000;
  return Math.round(diff);
}

function formatNextCharge(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00`);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function FinanceSubscriptionsSection({
  subscriptions,
  accentColor,
  onDelete,
}: Props) {
  const theme = useTheme();
  const total = useMemo(
    () => subscriptions.reduce((acc, s) => acc + s.monthlyAmount, 0),
    [subscriptions]
  );
  const dueSoon = useMemo(
    () => subscriptions.filter((s) => daysUntil(s.nextChargeDate) <= 7 && daysUntil(s.nextChargeDate) >= 0).length,
    [subscriptions]
  );

  if (subscriptions.length === 0) {
    return (
      <AppCard
        variant="default"
        title="No subscriptions tracked"
        subtitle="Add one. They drain quieter when you're not looking."
        rightSlot={
          <MaterialIcons
            name="repeat"
            size={20}
            color={theme.colors.textMuted}
          />
        }
      >
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textMuted, marginTop: 4 },
          ]}
        >
          Subscriptions got you in a chokehold? Make them visible first.
        </Text>
      </AppCard>
    );
  }

  return (
    <AppCard
      variant="accent"
      title={`${money(total)}/mo total`}
      subtitle={
        dueSoon > 0
          ? `${subscriptions.length} active · ${dueSoon} hitting in 7 days`
          : `${subscriptions.length} active recurring charges`
      }
      rightSlot={
        <View
          style={[
            styles.totalChip,
            { borderColor: accentColor, backgroundColor: `${accentColor}1f` },
          ]}
        >
          <MaterialIcons name="autorenew" size={14} color={accentColor} />
        </View>
      }
    >
      <View style={styles.list}>
        {subscriptions.map((s) => {
          const dUntil = daysUntil(s.nextChargeDate);
          const isOverdue = dUntil < 0;
          const isUrgent = dUntil >= 0 && dUntil <= 7;
          const tone = isOverdue
            ? theme.colors.error
            : isUrgent
              ? theme.colors.warning
              : theme.colors.textSecondary;
          return (
            <View
              key={s.id}
              style={[
                styles.row,
                {
                  backgroundColor: theme.colors.surfaceElevated,
                  borderColor: theme.colors.borderLight,
                },
              ]}
            >
              <View
                style={[
                  styles.amountChip,
                  {
                    backgroundColor: `${accentColor}1a`,
                    borderColor: `${accentColor}55`,
                  },
                ]}
              >
                <Text
                  style={[
                    theme.typography.bodyStrong,
                    {
                      color: accentColor,
                      fontVariant: ['tabular-nums'],
                    },
                  ]}
                >
                  {money(s.monthlyAmount)}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textMuted, fontSize: 10 },
                  ]}
                >
                  /mo
                </Text>
              </View>

              <View style={styles.body}>
                <Text
                  style={[
                    theme.typography.bodyStrong,
                    { color: theme.colors.text },
                  ]}
                  numberOfLines={1}
                >
                  {s.name}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: tone },
                  ]}
                  numberOfLines={1}
                >
                  {isOverdue
                    ? `Overdue ${Math.abs(dUntil)}d · ${formatNextCharge(s.nextChargeDate)}`
                    : dUntil === 0
                      ? 'Charging today'
                      : `Next ${formatNextCharge(s.nextChargeDate)} · ${dUntil}d`}
                </Text>
              </View>

              <Pressable
                onPress={() => void onDelete(s.id)}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.removeBtn,
                  pressed && styles.pressed,
                ]}
                accessibilityLabel={`Remove ${s.name}`}
              >
                <MaterialIcons
                  name="close"
                  size={18}
                  color={theme.colors.textMuted}
                />
              </Pressable>
            </View>
          );
        })}
      </View>

      <View style={styles.actionFooter}>
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textMuted },
          ]}
        >
          {dueSoon > 0
            ? 'A few are hunting your card this week. Decide first, swipe later.'
            : 'Recurring charges add up faster than guilt.'}
        </Text>
        <AppButton
          variant="ghost"
          size="sm"
          iconLeft={
            <MaterialIcons
              name="block"
              size={14}
              color={theme.colors.text}
            />
          }
          onPress={() => {
            /* TODO: open cancellation flow once available. */
          }}
        >
          Plan cancellations
        </AppButton>
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  amountChip: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  removeBtn: {
    padding: 4,
  },
  pressed: {
    opacity: 0.7,
  },
  totalChip: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionFooter: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});

export default FinanceSubscriptionsSection;
