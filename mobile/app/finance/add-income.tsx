/**
 * Add income entry (finance mode).
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/primitives';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import { useFinance } from '@/features/finance/hooks/useFinance';
import { getModeById } from '@/shared/data/modes';
import { useTheme } from '@/theme';

const MONEY = getModeById('money');
const ACCENT = MONEY?.secondaryColor ?? MONEY?.color ?? '#22c55e';

export default function AddIncomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { addIncome } = useFinance();
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const onSave = async () => {
    const n = parseFloat(amount.replace(/,/g, '.'));
    if (!Number.isFinite(n) || n <= 0 || !source.trim()) return;
    setSaving(true);
    try {
      await addIncome({
        amount: n,
        source: source.trim(),
        date: getTodayDateStr(),
        note: note.trim() || undefined,
      });
      router.back();
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.colors.background }]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={24} color={theme.colors.text} />
        </Pressable>
        <Text style={[theme.typography.h2, { color: theme.colors.text, flex: 1 }]}>
          Add income
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <Text style={[theme.typography.label, { color: theme.colors.textMuted }]}>
            AMOUNT
          </Text>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={theme.colors.textMuted}
            style={[
              styles.input,
              theme.typography.h2,
              {
                color: theme.colors.text,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surfaceElevated,
              },
            ]}
          />

          <Text
            style={[
              theme.typography.label,
              { color: theme.colors.textMuted, marginTop: 16 },
            ]}
          >
            SOURCE
          </Text>
          <TextInput
            value={source}
            onChangeText={setSource}
            placeholder="Paycheck, side hustle…"
            placeholderTextColor={theme.colors.textMuted}
            style={[
              styles.input,
              theme.typography.body,
              {
                color: theme.colors.text,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surfaceElevated,
              },
            ]}
          />

          <Text
            style={[
              theme.typography.label,
              { color: theme.colors.textMuted, marginTop: 16 },
            ]}
          >
            NOTE (OPTIONAL)
          </Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Optional context"
            placeholderTextColor={theme.colors.textMuted}
            style={[
              styles.input,
              theme.typography.body,
              {
                color: theme.colors.text,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surfaceElevated,
              },
            ]}
          />

          <AppButton
            variant="primary"
            size="lg"
            fullWidth
            loading={saving}
            disabled={!amount.trim() || !source.trim()}
            onPress={() => void onSave()}
            style={styles.save}
          >
            Save income
          </AppButton>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  form: { padding: 20, paddingBottom: 40 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 6,
  },
  save: { marginTop: 24 },
});
