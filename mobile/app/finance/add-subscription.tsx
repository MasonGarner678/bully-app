import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { PrimaryButton } from '@/shared/ui/buttons';
import { useFinance } from '@/features/finance/hooks/useFinance';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import { getModeById } from '@/shared/data/modes';
import { theme } from '@/shared/theme/theme';
import { useAppearance } from '@/shared/contexts/AppearanceContext';

const { colors, spacing, borderRadius, typography } = theme;
const MONEY = getModeById('money');
const ACCENT = MONEY?.secondaryColor ?? MONEY?.color ?? '#22c55e';

export default function AddSubscriptionScreen() {
  const router = useRouter();
  const { palette } = useAppearance();
  const { addSubscription, refresh } = useFinance();
  const [name, setName] = useState('');
  const [monthlyAmount, setMonthlyAmount] = useState('');
  const [nextChargeDate, setNextChargeDate] = useState(getTodayDateStr());

  const onSave = useCallback(async () => {
    const n = parseFloat(monthlyAmount.replace(/,/g, ''));
    if (Number.isNaN(n) || n < 0 || !name.trim()) return;
    await addSubscription({
      name: name.trim(),
      monthlyAmount: n,
      nextChargeDate: nextChargeDate.trim() || getTodayDateStr(),
    });
    await refresh();
    router.back();
  }, [name, monthlyAmount, nextChargeDate, addSubscription, refresh, router]);

  const inputStyle = [
    styles.input,
    {
      backgroundColor: palette.card,
      borderColor: palette.border,
      color: palette.text,
    },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.iconBtn}>
            <MaterialIcons name="arrow-back" size={26} color={palette.text} />
          </Pressable>
          <Text style={[styles.title, { color: palette.text }]}>Add subscription</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={[styles.scroll, { backgroundColor: palette.background }]}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.label, { color: palette.textMuted }]}>Name</Text>
          <TextInput
            style={inputStyle}
            placeholder="Netflix, gym app, cloud storage…"
            placeholderTextColor={palette.textMuted}
            value={name}
            onChangeText={setName}
          />

          <Text style={[styles.label, { color: palette.textMuted }]}>Monthly cost</Text>
          <TextInput
            style={inputStyle}
            placeholder="0.00"
            placeholderTextColor={palette.textMuted}
            keyboardType="decimal-pad"
            value={monthlyAmount}
            onChangeText={setMonthlyAmount}
          />

          <Text style={[styles.label, { color: palette.textMuted }]}>Next charge (YYYY-MM-DD)</Text>
          <TextInput
            style={inputStyle}
            placeholder={getTodayDateStr()}
            placeholderTextColor={palette.textMuted}
            value={nextChargeDate}
            onChangeText={setNextChargeDate}
            autoCapitalize="none"
          />

          <PrimaryButton
            title="Save subscription"
            onPress={onSave}
            style={{ ...styles.saveBtn, backgroundColor: ACCENT }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  iconBtn: { padding: spacing.sm },
  headerSpacer: { width: 40 },
  title: { ...typography.h3, color: colors.text },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  label: {
    ...typography.captionStrong,
    color: colors.textMuted,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    color: colors.text,
    ...typography.body,
  },
  saveBtn: { marginTop: spacing.xl },
});
