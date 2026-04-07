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
import { PrimaryButton } from '@/shared/ui/buttons';
import { budgetPaceFromPercent } from '@/features/finance/services/financePace';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { darkPalette } from '@/shared/theme/appearancePalette';
import { ModeAccentCard } from '@/features/dashboard/components/ModeAccentCard';
import { getBudgetPaceSurfaces } from '@/shared/theme/semanticSurfaces';

const { colors, spacing, borderRadius, typography } = theme;

function daysLeftInMonthIncludingToday(): number {
  const d = new Date();
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return last - d.getDate() + 1;
}

interface BudgetTrainerCardProps {
  monthlyBudget: number;
  spent: number;
  remaining: number;
  percentUsed: number;
  accentColor: string;
  animateKey: string | number;
  onSaveMonthlyBudget: (nextTotal: number) => Promise<void>;
  palette?: AppearancePalette;
  isDark?: boolean;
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
  palette: paletteProp,
  isDark: isDarkProp,
}: BudgetTrainerCardProps) {
  const palette = paletteProp ?? darkPalette;
  const isDark = isDarkProp ?? true;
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

  const barFillColor =
    percentUsed >= 100 ? colors.error : percentUsed >= 75 ? colors.warning : colors.success;

  const daysLeft = Math.max(1, daysLeftInMonthIncludingToday());
  const dailyAllowance = remaining > 0 ? remaining / daysLeft : 0;

  const paceSurf = getBudgetPaceSurfaces(isDark, pace.key);

  const onSave = useCallback(async () => {
    const n = parseFloat(draft.replace(/,/g, ''));
    if (Number.isNaN(n) || n < 0) return;
    await onSaveMonthlyBudget(n);
    setEditOpen(false);
  }, [draft, onSaveMonthlyBudget]);

  return (
    <>
    <ModeAccentCard palette={palette} accentColor={accentColor} isDark={isDark} radius={borderRadius.xxl}>
      <View style={styles.cardPad}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={[styles.kicker, { color: accentColor }]}>MONTHLY BUDGET</Text>
            <Text style={[styles.budgetLabel, { color: palette.textSecondary }]}>Total cap</Text>
          </View>
          <Pressable
            onPress={() => setEditOpen(true)}
            hitSlop={12}
            style={({ pressed }) => [
              styles.editBtn,
              { backgroundColor: palette.surface },
              pressed && styles.pressed,
            ]}
            accessibilityLabel="Edit monthly budget"
          >
            <MaterialIcons name="edit" size={22} color={accentColor} />
          </Pressable>
        </View>

        <Text style={[styles.heroAmount, { color: palette.text }]}>{money(monthlyBudget)}</Text>

        <View
          style={[
            styles.pacePill,
            {
              borderColor: paceSurf.borderColor,
              backgroundColor: paceSurf.backgroundColor,
            },
          ]}
        >
          <Text style={[styles.paceText, { color: paceSurf.textColor }]}>{pace.label}</Text>
        </View>

        <Animated.View style={{ opacity: amountsFade }}>
          <View style={styles.row}>
            <View>
              <Text style={[styles.smallLabel, { color: palette.textMuted }]}>Spent</Text>
              <Text style={[styles.rowValue, { color: palette.text }]}>{money(spent)}</Text>
            </View>
            <View style={styles.rowRight}>
              <Text style={[styles.smallLabel, { color: palette.textMuted }]}>Left</Text>
              <Text
                style={[
                  styles.remaining,
                  remaining > 0 ? { color: colors.success } : { color: colors.error },
                ]}
              >
                {money(remaining)}
              </Text>
            </View>
          </View>
        </Animated.View>

        <View style={[styles.track, { backgroundColor: palette.surface }]}>
          <Animated.View
            style={[
              styles.fill,
              {
                width: widthInterpolate as DimensionValue,
                backgroundColor: barFillColor,
              },
            ]}
          />
        </View>
        <Text style={[styles.dailyLine, { color: palette.text }]}>
          You have{' '}
          <Text style={{ fontWeight: '800', color: barFillColor }}>
            {money(dailyAllowance)}
          </Text>{' '}
          left per day <Text style={{ color: palette.textMuted }}>(roughly, this month)</Text>
        </Text>
        <Text style={[styles.captionStrong, { color: palette.textSecondary }]}>
          You&apos;ve used {percentUsed}% of your budget.
        </Text>
        <Text style={[styles.captionHint, { color: palette.textMuted }]}>
          Tap the pencil to adjust your cap without leaving this screen.
        </Text>
      </View>
    </ModeAccentCard>

      <Modal visible={editOpen} transparent animationType="fade" onRequestClose={() => setEditOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setEditOpen(false)} />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalCenter}
          >
            <View
              style={[
                styles.sheet,
                {
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.sheetTitle, { color: palette.text }]}>Monthly budget</Text>
              <Text style={[styles.sheetHint, { color: palette.textMuted }]}>
                What you&apos;re willing to spend this month.
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: accentColor,
                    backgroundColor: palette.surface,
                    color: palette.text,
                  },
                ]}
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor={palette.textMuted}
                value={draft}
                onChangeText={setDraft}
              />
              <PrimaryButton
                title="Save"
                onPress={onSave}
                style={{ ...styles.saveBtn, backgroundColor: accentColor }}
              />
              <Pressable onPress={() => setEditOpen(false)} style={styles.cancelSheet}>
                <Text style={[styles.cancelSheetText, { color: palette.textMuted }]}>Cancel</Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  cardPad: {
    padding: spacing.xl,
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
  },
  pressed: { opacity: 0.85 },
  kicker: { ...typography.label, marginBottom: 4 },
  budgetLabel: { ...typography.caption },
  heroAmount: {
    ...typography.hero,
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
  paceText: {
    ...typography.captionStrong,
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
  smallLabel: { ...typography.caption, marginBottom: 4 },
  rowValue: { ...typography.h2 },
  remaining: {
    ...typography.h2,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  track: {
    height: 12,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  dailyLine: {
    ...typography.bodyStrong,
    marginTop: spacing.sm,
  },
  captionStrong: {
    ...typography.captionStrong,
    marginTop: spacing.xs,
  },
  captionHint: {
    ...typography.caption,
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
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    borderWidth: 1,
  },
  sheetTitle: { ...typography.h2 },
  sheetHint: { ...typography.caption, marginTop: spacing.xs, marginBottom: spacing.md },
  input: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    ...typography.body,
    marginBottom: spacing.lg,
  },
  saveBtn: { marginBottom: spacing.sm },
  cancelSheet: { alignItems: 'center', paddingVertical: spacing.md },
  cancelSheetText: { ...typography.body },
});
