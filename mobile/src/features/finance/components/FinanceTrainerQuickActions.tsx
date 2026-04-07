import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { getCardShadow } from '@/shared/theme/cardElevation';
import type { ExpenseEntry } from '@/features/finance/types/finance';

const { spacing, borderRadius, typography } = theme;

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

interface SecondaryAction {
  key: string;
  label: string;
  icon: IconName;
  onPress: () => void;
}

interface FinanceTrainerQuickActionsProps {
  accentColor: string;
  palette: AppearancePalette;
  isDark?: boolean;
  onAddExpense: () => void;
  onAddIncome: () => void;
  secondary: SecondaryAction[];
  showHeading?: boolean;
  /** Last few expenses for 1-tap repeat (same category/amount, today). */
  recentExpenses?: ExpenseEntry[];
  onRepeatExpense?: (template: ExpenseEntry) => void;
  /** Category ids to suggest (e.g. top spend this month). */
  suggestedCategoryIds?: string[];
  categoryLabel: (id: string) => string;
  onSuggestCategory?: (categoryId: string) => void;
}

function fmtQuick(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

/**
 * Add expense + Add income: identical full-width tiles, stacked; shortcuts + chips below.
 */
export function FinanceTrainerQuickActions({
  accentColor,
  palette,
  isDark = true,
  onAddExpense,
  onAddIncome,
  secondary,
  showHeading = true,
  recentExpenses = [],
  onRepeatExpense,
  suggestedCategoryIds = [],
  categoryLabel,
  onSuggestCategory,
}: FinanceTrainerQuickActionsProps) {
  const lift = getCardShadow(isDark);

  return (
    <View style={styles.wrap}>
      {showHeading ? (
        <Text style={[styles.sectionLabel, { color: accentColor }]}>Quick actions</Text>
      ) : null}

      <View style={styles.primaryStack}>
        <Pressable
          onPress={onAddExpense}
          style={({ pressed }) => [
            styles.primaryTile,
            { backgroundColor: accentColor, borderColor: accentColor },
            lift,
            pressed && styles.pressed,
            pressed && styles.tilePressed,
          ]}
        >
          <MaterialIcons name="remove-circle-outline" size={24} color="#fafafa" />
          <Text style={styles.primaryTileTitle}>Add expense</Text>
          <Text style={styles.primaryTileSub}>Fast log</Text>
        </Pressable>

        <Pressable
          onPress={onAddIncome}
          style={({ pressed }) => [
            styles.primaryTile,
            { backgroundColor: accentColor, borderColor: accentColor },
            lift,
            pressed && styles.pressed,
            pressed && styles.tilePressed,
          ]}
        >
          <MaterialIcons name="add-circle-outline" size={24} color="#fafafa" />
          <Text style={styles.primaryTileTitle}>Add income</Text>
          <Text style={styles.primaryTileSub}>Log deposits</Text>
        </Pressable>
      </View>

      {(recentExpenses.length > 0 && onRepeatExpense) || (suggestedCategoryIds.length > 0 && onSuggestCategory) ? (
        <View style={styles.chipsBlock}>
          {recentExpenses.length > 0 && onRepeatExpense ? (
            <>
              <Text style={[styles.chipsLabel, { color: palette.textSecondary }]}>Repeat</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                {recentExpenses.map((e) => (
                  <Pressable
                    key={e.id}
                    onPress={() => onRepeatExpense(e)}
                    style={({ pressed }) => [
                      styles.miniChip,
                      { borderColor: palette.border, backgroundColor: palette.surfaceElevated },
                      pressed && { opacity: 0.88 },
                    ]}
                  >
                    <Text style={[styles.miniChipText, { color: palette.text }]} numberOfLines={1}>
                      {fmtQuick(e.amount)} · {e.description?.trim() || categoryLabel(e.categoryId)}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          ) : null}
          {suggestedCategoryIds.length > 0 && onSuggestCategory ? (
            <>
              <Text style={[styles.chipsLabel, { color: palette.textSecondary }]}>Suggest</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                {suggestedCategoryIds.map((id) => (
                  <Pressable
                    key={id}
                    onPress={() => onSuggestCategory(id)}
                    style={({ pressed }) => [
                      styles.miniChip,
                      { borderColor: `${accentColor}55`, backgroundColor: `${accentColor}18` },
                      pressed && { opacity: 0.88 },
                    ]}
                  >
                    <Text style={[styles.miniChipText, { color: accentColor }]}>{categoryLabel(id)}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          ) : null}
        </View>
      ) : null}

      <View style={styles.secondaryRow}>
        {secondary.map((a) => (
          <Pressable
            key={a.key}
            onPress={a.onPress}
            style={({ pressed }) => [
              styles.secondaryBtn,
              {
                backgroundColor: palette.card,
                borderColor: palette.border,
              },
              pressed && styles.pressed,
              lift,
            ]}
          >
            <View style={[styles.iconWrap, { backgroundColor: `${accentColor}22` }]}>
              <MaterialIcons name={a.icon} size={22} color={accentColor} />
            </View>
            <Text style={[styles.secondaryLabel, { color: palette.text }]} numberOfLines={2}>
              {a.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  sectionLabel: { ...typography.h3, marginBottom: spacing.xs, letterSpacing: -0.2 },
  primaryStack: {
    gap: spacing.sm,
  },
  primaryTile: {
    width: '100%',
    borderRadius: borderRadius.xxl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    alignItems: 'flex-start',
    gap: spacing.xs,
    borderWidth: 2,
  },
  pressed: { opacity: 0.92 },
  tilePressed: { transform: [{ scale: 0.99 }] },
  primaryTileTitle: {
    ...typography.bodyStrong,
    color: '#fafafa',
    marginTop: spacing.xs,
    fontSize: 17,
  },
  primaryTileSub: {
    ...typography.caption,
    color: 'rgba(250,250,250,0.88)',
  },
  chipsBlock: { gap: spacing.xs },
  chipsLabel: { ...typography.captionStrong, marginTop: spacing.xs },
  chipsRow: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.xs },
  miniChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    maxWidth: 220,
  },
  miniChipText: { ...typography.captionStrong },
  secondaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  secondaryBtn: {
    flex: 1,
    minWidth: 0,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    borderWidth: 1,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  secondaryLabel: {
    ...typography.captionStrong,
    textAlign: 'center',
    fontSize: 11,
  },
});
