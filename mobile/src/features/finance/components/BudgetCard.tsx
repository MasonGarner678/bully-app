/**
 * BudgetCard — monthly cap editor + spend progress.
 *
 * Rebuilt on `@/components/primitives` + `@/theme`. Prop contract preserved.
 * TODO: Inline category cap editor + sparkline of monthly burn.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import {
  AppButton,
  AppCard,
  ProgressBar,
} from '@/components/primitives';
import { budgetPaceFromPercent } from '@/features/finance/services/financePace';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { useTheme } from '@/theme';

type Props = {
  monthlyBudget: number;
  spent: number;
  remaining: number;
  percentUsed: number;
  accentColor: string;
  animateKey?: string;
  palette: AppearancePalette;
  isDark: boolean;
  onSaveMonthlyBudget: (n: number) => Promise<void>;
};

function money(n: number): string {
  return n.toLocaleString(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

export function BudgetCard({
  monthlyBudget,
  spent,
  remaining,
  percentUsed,
  accentColor,
  onSaveMonthlyBudget,
}: Props) {
  const theme = useTheme();
  const [draft, setDraft] = useState(String(Math.round(monthlyBudget)));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(String(Math.round(monthlyBudget)));
  }, [monthlyBudget]);

  const pace = useMemo(() => budgetPaceFromPercent(percentUsed), [percentUsed]);
  const paceColor =
    pace.key === 'overspending'
      ? theme.colors.error
      : pace.key === 'watch'
        ? theme.colors.warning
        : theme.colors.success;

  const dirty = (Number(draft) || 0) !== Math.round(monthlyBudget);

  const handleSave = async () => {
    const next = Number(draft) || monthlyBudget;
    setSaving(true);
    try {
      await onSaveMonthlyBudget(next);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppCard
      variant="elevated"
      title="Monthly cap"
      subtitle={`${money(spent)} spent · ${pace.label}`}
    >
      <View style={styles.editRow}>
        <View
          style={[
            styles.inputWrap,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.h2,
              { color: theme.colors.textSecondary, marginRight: 4 },
            ]}
          >
            $
          </Text>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={theme.colors.textMuted}
            style={[
              styles.input,
              {
                color: theme.colors.text,
                fontFamily: theme.fonts.displayBold,
              },
            ]}
            selectionColor={accentColor}
          />
        </View>
        <AppButton
          variant={dirty ? 'primary' : 'secondary'}
          size="md"
          onPress={handleSave}
          loading={saving}
          disabled={!dirty || saving}
          hapticStrength="medium"
        >
          Save cap
        </AppButton>
      </View>

      <ProgressBar
        value={Math.min(percentUsed, 100)}
        max={100}
        color={paceColor}
        height={10}
        animated
        style={styles.bar}
        showPercent
        label={`${money(remaining)} left`}
      />

      <View style={styles.footer}>
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textMuted },
          ]}
        >
          {percentUsed >= 100
            ? 'Brokey behavior detected. Bleed stopped here.'
            : percentUsed >= 75
              ? 'Watch the pace — discipline beats panic.'
              : 'Under control. Keep it boring.'}
        </Text>
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    fontSize: 22,
    paddingVertical: 0,
    fontVariant: ['tabular-nums'],
  },
  bar: {
    marginTop: 4,
  },
  footer: {
    marginTop: 10,
  },
});

export default BudgetCard;
