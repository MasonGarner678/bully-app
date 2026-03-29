import { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  type DimensionValue,
  Modal,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { PrimaryButton } from '@/components/buttons';
import { budgetPaceFromPercent } from '@/lib/financePace';
import { theme } from '@/lib/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface BudgetTrainerCardProps {
  monthlyBudget: number;
  spent: number;
  remaining: number;
  percentUsed: number;
  accentColor: string;
  animateKey: string | number;
  onSaveMonthlyBudget: (nextTotal: number) => Promise<void>;
}

function money(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

export function BudgetTrainerCard({
  monthlyBudget,
  spent,
  remaining,
  percentUsed,
  accentColor,
  animateKey,
  onSaveMonthlyBudget,
}: BudgetTrainerCardProps) {
  const pct = Math.min(100, Math.max(0, percentUsed));
  const barAnim = useRef(new Animated.Value(0)).current;
  const amountsFade = useRef(new Animated.Value(1)).current;
  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState(String(monthlyBudget));
  const pace = budgetPaceFromPercent(percentUsed);

  useEffect(() => {
    setDraft(String(monthlyBudget));
  }, [monthlyBudget]);

  useEffect(() => {
    barAnim.setValue(0);
    Animated.timing(barAnim, {
      toValue: pct,
      duration: 520,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [animateKey, pct, barAnim]);

  useEffect(() => {
    amountsFade.setValue(0.55);
    Animated.timing(amountsFade, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [animateKey, amountsFade]);

  const widthInterpolate = barAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  const paceStyle =
    pace.key === 'overspending'
      ? styles.paceBad
      : pace.key === 'tight'
        ? styles.paceWarn
        : styles.paceOk;

  const onSave = useCallback(async () => {
    const n = parseFloat(draft.replace(/,/g, ''));
    if (Number.isNaN(n) || n < 0) return;
    await onSaveMonthlyBudget(n);
    setEditOpen(false);
  }, [draft, onSaveMonthlyBudget]);

  return (
    <View style={[styles.card, cardShadow]}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={[styles.kicker, { color: accentColor }]}>MONTHLY BUDGET</Text>
          <Text style={styles.budgetLabel}>Total cap</Text>
        </View>
        <Pressable
          onPress={() => setEditOpen(true)}
          hitSlop={12}
          style={({ pressed }) => [styles.editBtn, pressed && styles.pressed]}
          accessibilityLabel="Edit monthly budget"
        >
          <MaterialIcons name="edit" size={22} color={accentColor} />
        </Pressable>
      </View>

      <Text style={styles.heroAmount}>{money(monthlyBudget)}</Text>

      <View style={[styles.pacePill, paceStyle]}>
        <Text
          style={[
            styles.paceText,
            pace.key === 'on_track' && { color: colors.success },
            pace.key === 'tight' && { color: colors.warning },
            pace.key === 'overspending' && { color: colors.error },
          ]}
        >
          {pace.label}
        </Text>
      </View>

      <Animated.View style={{ opacity: amountsFade }}>
        <View style={styles.row}>
          <View>
            <Text style={styles.smallLabel}>Spent</Text>
            <Text style={styles.rowValue}>{money(spent)}</Text>
          </View>
          <View style={styles.rowRight}>
            <Text style={styles.smallLabel}>Left</Text>
            <Text style={[styles.remaining, remaining > 0 ? styles.remainingOk : styles.remainingBad]}>
              {money(remaining)}
            </Text>
          </View>
        </View>
      </Animated.View>

      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            {
              width: widthInterpolate as DimensionValue,
              backgroundColor: accentColor,
            },
          ]}
        />
      </View>
      <Text style={styles.captionStrong}>You&apos;ve used {percentUsed}% of your budget.</Text>
      <Text style={styles.captionHint}>Tap the pencil to adjust your cap without leaving this screen.</Text>

      <Modal visible={editOpen} transparent animationType="fade" onRequestClose={() => setEditOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setEditOpen(false)} />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalCenter}
          >
            <View style={styles.sheet}>
              <Text style={styles.sheetTitle}>Monthly budget</Text>
              <Text style={styles.sheetHint}>What you&apos;re willing to spend this month.</Text>
              <TextInput
                style={[styles.input, { borderColor: accentColor }]}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                value={draft}
                onChangeText={setDraft}
              />
              <PrimaryButton
                title="Save"
                onPress={onSave}
                style={{ ...styles.saveBtn, backgroundColor: accentColor }}
              />
              <Pressable onPress={() => setEditOpen(false)} style={styles.cancelSheet}>
                <Text style={styles.cancelSheetText}>Cancel</Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  editBtn: {
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.85 },
  kicker: { ...typography.label, marginBottom: 4 },
  budgetLabel: { ...typography.caption, color: colors.textSecondary },
  heroAmount: {
    ...typography.hero,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  pacePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    marginBottom: spacing.md,
    borderWidth: 1,
  },
  paceOk: { borderColor: `${colors.success}55`, backgroundColor: `${colors.success}12` },
  paceWarn: { borderColor: `${colors.warning}55`, backgroundColor: `${colors.warning}14` },
  paceBad: { borderColor: `${colors.error}55`, backgroundColor: `${colors.error}12` },
  paceText: {
    ...typography.captionStrong,
    color: colors.warning,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    fontSize: 11,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  rowRight: { alignItems: 'flex-end' },
  smallLabel: { ...typography.caption, color: colors.textMuted, marginBottom: 4 },
  rowValue: { ...typography.h2, color: colors.text },
  remaining: {
    ...typography.h2,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  remainingOk: { color: colors.success },
  remainingBad: { color: colors.error },
  track: {
    height: 12,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  captionStrong: {
    ...typography.captionStrong,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  captionHint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  modalCenter: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sheetTitle: { ...typography.h2, color: colors.text },
  sheetHint: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.md },
  input: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    color: colors.text,
    ...typography.body,
    marginBottom: spacing.lg,
  },
  saveBtn: { marginBottom: spacing.sm },
  cancelSheet: { alignItems: 'center', paddingVertical: spacing.md },
  cancelSheetText: { ...typography.body, color: colors.textMuted },
});
