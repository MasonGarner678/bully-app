/**
 * FinanceTrainerQuickActions — top-of-finance action surface.
 *
 * Rebuilt on `@/components/primitives` + `@/theme`. Prop contract preserved.
 * Now actually renders suggested categories + recent expense quick-repeats
 * (previously props were accepted but unused).
 *
 * TODO: Split into dedicated finance routes once the section deep-links exist.
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/primitives';
import type { ExpenseEntry } from '@/features/finance/types/finance';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { useHaptics, useTheme } from '@/theme';

type SecondaryAction = {
  key: string;
  label: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  onPress: () => void;
};

type Props = {
  accentColor: string;
  palette: AppearancePalette;
  isDark: boolean;
  showHeading?: boolean;
  onAddExpense: () => void;
  onAddIncome: () => void;
  recentExpenses: ExpenseEntry[];
  onRepeatExpense: (e: ExpenseEntry) => void | Promise<void>;
  suggestedCategoryIds: string[];
  categoryLabel: (id: string) => string;
  onSuggestCategory: (id: string) => void;
  secondary: SecondaryAction[];
};

function money(n: number): string {
  return n.toLocaleString(undefined, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

export function FinanceTrainerQuickActions({
  accentColor,
  showHeading = true,
  onAddExpense,
  onAddIncome,
  recentExpenses,
  onRepeatExpense,
  suggestedCategoryIds,
  categoryLabel,
  onSuggestCategory,
  secondary,
}: Props) {
  const theme = useTheme();
  const haptics = useHaptics();

  const recent = recentExpenses.slice(0, 3);

  return (
    <View style={styles.wrap}>
      {showHeading ? (
        <Text
          style={[
            theme.typography.bodyStrong,
            { color: theme.colors.text },
          ]}
        >
          Quick actions
        </Text>
      ) : null}

      <View style={styles.primaryRow}>
        <AppButton
          variant="primary"
          size="lg"
          fullWidth={false}
          onPress={onAddExpense}
          iconLeft={
            <MaterialIcons name="remove-circle" size={18} color="#fafafa" />
          }
          hapticStrength="medium"
          style={styles.primaryAction}
        >
          Add expense
        </AppButton>
        <AppButton
          variant="secondary"
          size="lg"
          onPress={onAddIncome}
          iconLeft={
            <MaterialIcons name="add-circle" size={18} color={accentColor} />
          }
          hapticStrength="selection"
          style={styles.primaryAction}
        >
          Add income
        </AppButton>
      </View>

      {suggestedCategoryIds.length > 0 ? (
        <View style={styles.subRow}>
          <Text
            style={[
              theme.typography.label,
              {
                color: theme.colors.textMuted,
                marginBottom: 6,
              },
            ]}
          >
            QUICK ADD TO
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipScroll}
          >
            {suggestedCategoryIds.map((id) => (
              <Pressable
                key={id}
                onPress={() => {
                  haptics.selection();
                  onSuggestCategory(id);
                }}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    borderColor: `${accentColor}66`,
                    backgroundColor: `${accentColor}14`,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <MaterialIcons
                  name="add"
                  size={14}
                  color={accentColor}
                />
                <Text
                  style={[
                    theme.typography.captionStrong,
                    { color: accentColor },
                  ]}
                  numberOfLines={1}
                >
                  {categoryLabel(id)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {recent.length > 0 ? (
        <View style={styles.subRow}>
          <Text
            style={[
              theme.typography.label,
              {
                color: theme.colors.textMuted,
                marginBottom: 6,
              },
            ]}
          >
            REPEAT RECENT
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipScroll}
          >
            {recent.map((e) => (
              <Pressable
                key={e.id}
                onPress={() => {
                  haptics.light();
                  void onRepeatExpense(e);
                }}
                style={({ pressed }) => [
                  styles.repeatChip,
                  {
                    borderColor: theme.colors.borderLight,
                    backgroundColor: theme.colors.surfaceElevated,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <MaterialIcons
                  name="replay"
                  size={14}
                  color={theme.colors.textSecondary}
                />
                <View>
                  <Text
                    style={[
                      theme.typography.captionStrong,
                      {
                        color: theme.colors.text,
                        fontVariant: ['tabular-nums'],
                      },
                    ]}
                  >
                    {money(e.amount)}
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textMuted, fontSize: 10 },
                    ]}
                    numberOfLines={1}
                  >
                    {categoryLabel(e.categoryId)}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {secondary.length > 0 ? (
        <View style={styles.secondaryRow}>
          {secondary.map((s) => (
            <Pressable
              key={s.key}
              onPress={() => {
                haptics.selection();
                s.onPress();
              }}
              style={({ pressed }) => [
                styles.secondaryChip,
                {
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.surfaceElevated,
                },
                pressed && styles.pressed,
              ]}
            >
              <MaterialIcons name={s.icon} size={16} color={accentColor} />
              <Text
                style={[
                  theme.typography.captionStrong,
                  { color: theme.colors.text },
                ]}
                numberOfLines={1}
              >
                {s.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 12,
  },
  primaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryAction: {
    flex: 1,
  },
  subRow: {
    gap: 0,
  },
  chipScroll: {
    gap: 8,
    paddingRight: 16,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  repeatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  secondaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  secondaryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: {
    opacity: 0.85,
  },
});

export default FinanceTrainerQuickActions;
