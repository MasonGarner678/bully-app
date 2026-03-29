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
import { PrimaryButton } from '@/components/buttons';
import { useFinance } from '@/hooks/useFinance';
import { getTodayDateStr } from '@/lib/taskStorage';
import { getModeById } from '@/data/modes';
import { theme } from '@/lib/theme';

const { colors, spacing, borderRadius, typography } = theme;
const MONEY = getModeById('money');
const ACCENT = MONEY?.secondaryColor ?? MONEY?.color ?? '#22c55e';

export default function AddIncomeScreen() {
  const router = useRouter();
  const { addIncome, refresh } = useFinance();
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('');
  const [dateStr, setDateStr] = useState(getTodayDateStr());
  const [note, setNote] = useState('');

  const onSave = useCallback(async () => {
    const n = parseFloat(amount.replace(/,/g, ''));
    if (Number.isNaN(n) || n < 0 || !source.trim()) return;
    await addIncome({
      amount: n,
      source: source.trim(),
      date: dateStr,
      note: note.trim() || undefined,
    });
    await refresh();
    router.back();
  }, [amount, source, dateStr, note, addIncome, refresh, router]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.iconBtn}>
            <MaterialIcons name="close" size={26} color={colors.text} />
          </Pressable>
          <Text style={styles.title}>Add income</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.label}>Amount</Text>
          <TextInput
            style={styles.input}
            placeholder="0.00"
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />

          <Text style={styles.label}>Source</Text>
          <TextInput
            style={styles.input}
            placeholder="Paycheck, side gig, refund…"
            placeholderTextColor={colors.textMuted}
            value={source}
            onChangeText={setSource}
          />

          <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            placeholder={getTodayDateStr()}
            placeholderTextColor={colors.textMuted}
            value={dateStr}
            onChangeText={setDateStr}
            autoCapitalize="none"
          />

          <Text style={styles.label}>Note (optional)</Text>
          <TextInput
            style={[styles.input, styles.note]}
            placeholder="Anything worth remembering"
            placeholderTextColor={colors.textMuted}
            value={note}
            onChangeText={setNote}
            multiline
          />

          <PrimaryButton
            title="Log income"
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
  label: { ...typography.captionStrong, color: colors.textMuted, marginBottom: spacing.xs, marginTop: spacing.md },
  input: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    color: colors.text,
    ...typography.body,
  },
  note: { minHeight: 80, textAlignVertical: 'top' },
  saveBtn: { marginTop: spacing.xl },
});
