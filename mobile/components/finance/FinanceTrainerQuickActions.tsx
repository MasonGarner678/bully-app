import { View, Text, Pressable, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';
import type { AppearancePalette } from '@/lib/appearancePalette';
import { getCardShadow } from '@/lib/cardElevation';

const { colors, spacing, borderRadius, typography } = theme;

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
}

/**
 * Add expense (dominant filled) + Add income (same card shape, bordered) stacked; compact row below.
 */
export function FinanceTrainerQuickActions({
  accentColor,
  palette,
  isDark = true,
  onAddExpense,
  onAddIncome,
  secondary,
}: FinanceTrainerQuickActionsProps) {
  const lift = getCardShadow(isDark);
  return (
    <View style={styles.wrap}>
      <Text style={[styles.sectionLabel, { color: accentColor }]}>QUICK ACTIONS</Text>
      <Pressable
        onPress={onAddExpense}
        style={({ pressed }) => [
          styles.primary,
          { backgroundColor: accentColor },
          lift,
          pressed && styles.pressed,
        ]}
      >
        <MaterialIcons name="remove-circle-outline" size={26} color="#fafafa" />
        <View style={styles.primaryTextCol}>
          <Text style={styles.primaryTitleOnAccent}>Add expense</Text>
          <Text style={styles.primarySubOnAccent}>Fast log — no bank required</Text>
        </View>
        <MaterialIcons name="chevron-right" size={28} color="#fafafa" />
      </Pressable>

      <Pressable
        onPress={onAddIncome}
        style={({ pressed }) => [
          styles.primary,
          styles.incomeCard,
          {
            backgroundColor: palette.card,
            borderColor: accentColor,
          },
          lift,
          pressed && styles.pressed,
        ]}
      >
        <MaterialIcons name="add-circle-outline" size={26} color={accentColor} />
        <View style={styles.primaryTextCol}>
          <Text style={[styles.primaryTitle, { color: palette.text }]}>Add income</Text>
          <Text style={[styles.primarySub, { color: palette.textSecondary }]}>
            Log what hit your account
          </Text>
        </View>
        <MaterialIcons name="chevron-right" size={28} color={accentColor} />
      </Pressable>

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
  wrap: { gap: spacing.sm },
  sectionLabel: { ...typography.label, marginBottom: spacing.xs },
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.xl,
  },
  incomeCard: {
    marginTop: spacing.sm,
    borderWidth: 2,
  },
  pressed: { opacity: 0.92 },
  primaryTextCol: { flex: 1 },
  primaryTitle: {
    ...typography.h3,
  },
  primaryTitleOnAccent: {
    ...typography.h3,
    color: '#fafafa',
  },
  primarySub: {
    ...typography.caption,
    marginTop: 2,
  },
  primarySubOnAccent: {
    ...typography.caption,
    color: 'rgba(250,250,250,0.88)',
    marginTop: 2,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  secondaryBtn: {
    flex: 1,
    minWidth: 0,
    borderRadius: borderRadius.lg,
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
