import { View, Text, Pressable, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

interface SecondaryAction {
  key: string;
  label: string;
  icon: IconName;
  onPress: () => void;
}

interface FinanceTrainerQuickActionsProps {
  accentColor: string;
  onAddExpense: () => void;
  secondary: SecondaryAction[];
}

/** Primary = add expense (dominant); others compact in a row. */
export function FinanceTrainerQuickActions({
  accentColor,
  onAddExpense,
  secondary,
}: FinanceTrainerQuickActionsProps) {
  return (
    <View style={styles.wrap}>
      <Text style={[styles.sectionLabel, { color: accentColor }]}>QUICK ACTIONS</Text>
      <Pressable
        onPress={onAddExpense}
        style={({ pressed }) => [styles.primary, { backgroundColor: accentColor }, pressed && styles.pressed]}
      >
        <MaterialIcons name="remove-circle-outline" size={26} color={colors.text} />
        <View style={styles.primaryTextCol}>
          <Text style={styles.primaryTitle}>Add expense</Text>
          <Text style={styles.primarySub}>Fast log — no bank required</Text>
        </View>
        <MaterialIcons name="chevron-right" size={28} color={colors.text} />
      </Pressable>
      <View style={styles.secondaryRow}>
        {secondary.map((a) => (
          <Pressable
            key={a.key}
            onPress={a.onPress}
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed, cardShadow]}
          >
            <View style={[styles.iconWrap, { backgroundColor: `${accentColor}22` }]}>
              <MaterialIcons name={a.icon} size={22} color={accentColor} />
            </View>
            <Text style={styles.secondaryLabel} numberOfLines={2}>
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
    ...cardShadow,
  },
  pressed: { opacity: 0.92 },
  primaryTextCol: { flex: 1 },
  primaryTitle: {
    ...typography.h3,
    color: colors.text,
  },
  primarySub: {
    ...typography.caption,
    color: 'rgba(250,250,250,0.85)',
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
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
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
    color: colors.text,
    textAlign: 'center',
    fontSize: 11,
  },
});
