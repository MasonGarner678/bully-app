import React, { useState, useEffect, useCallback } from 'react';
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
import { allCategories } from '@/lib/financeStorage';
import { getModeById } from '@/data/modes';
import { theme } from '@/lib/theme';

const { colors, spacing, borderRadius, typography } = theme;
const MONEY = getModeById('money');
const ACCENT = MONEY?.secondaryColor ?? MONEY?.color ?? '#22c55e';

export default function BudgetSetupScreen() {
  const router = useRouter();
  const { state, loading, setMonthlyBudget, setCategoryCaps, addCustomCategory, refresh } = useFinance();
  const [total, setTotal] = useState('');
  const [caps, setCaps] = useState<Record<string, string>>({});
  const [newCat, setNewCat] = useState('');

  useEffect(() => {
    if (!state) return;
    setTotal(String(state.budget.monthlyTotal));
    const next: Record<string, string> = {};
    for (const c of allCategories(state)) {
      const v = state.budget.categoryCaps[c.id];
      next[c.id] = v !== undefined && v > 0 ? String(v) : '';
    }
    setCaps(next);
  }, [state]);

  const onSave = useCallback(async () => {
    if (!state) return;
    const n = parseFloat(total.replace(/,/g, ''));
    if (Number.isNaN(n) || n < 0) return;
    const categoryCaps: Record<string, number> = {};
    for (const c of allCategories(state)) {
      const raw = caps[c.id]?.trim();
      if (!raw) continue;
      const v = parseFloat(raw);
      if (!Number.isNaN(v) && v >= 0) categoryCaps[c.id] = v;
    }
    await setMonthlyBudget(n, categoryCaps);
    await refresh();
    router.back();
  }, [state, total, caps, setMonthlyBudget, refresh, router]);

  const onAddCategory = useCallback(async () => {
    const id = await addCustomCategory(newCat);
    if (id) {
      setNewCat('');
      await refresh();
    }
  }, [newCat, addCustomCategory, refresh]);

  if (loading || !state) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Text style={styles.loading}>Loading…</Text>
      </SafeAreaView>
    );
  }

  const cats = allCategories(state);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <MaterialIcons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
          <Text style={styles.title}>Budget & goals</Text>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.intro}>
            Set your monthly ceiling. Category caps are optional — use them as mini-goals.
          </Text>

          <Text style={styles.label}>Monthly budget total</Text>
          <TextInput
            style={styles.input}
            keyboardType="decimal-pad"
            placeholder="3000"
            placeholderTextColor={colors.textMuted}
            value={total}
            onChangeText={setTotal}
          />

          <Text style={[styles.sectionTitle, { color: ACCENT }]}>CATEGORY CAPS (OPTIONAL)</Text>
          {cats.map((c) => (
            <View key={c.id} style={styles.row}>
              <Text style={styles.catName}>
                {c.name}
                {c.isCustom ? ' · custom' : ''}
              </Text>
              <TextInput
                style={styles.capInput}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={colors.textMuted}
                value={caps[c.id] ?? ''}
                onChangeText={(t) => setCaps((prev) => ({ ...prev, [c.id]: t }))}
              />
            </View>
          ))}

          <Text style={[styles.sectionTitle, { color: ACCENT }]}>NEW CUSTOM CATEGORY</Text>
          <View style={styles.addRow}>
            <TextInput
              style={[styles.input, styles.flex1]}
              placeholder="Name"
              placeholderTextColor={colors.textMuted}
              value={newCat}
              onChangeText={setNewCat}
            />
            <Pressable
              onPress={onAddCategory}
              style={[styles.addBtn, { backgroundColor: ACCENT }]}
            >
              <Text style={styles.addBtnText}>Add</Text>
            </Pressable>
          </View>

          <PrimaryButton
            title="Save budget"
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
  loading: { ...typography.body, color: colors.textMuted, padding: spacing.lg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  back: { padding: spacing.xs },
  title: { ...typography.h2, color: colors.text, flex: 1 },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  intro: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg },
  label: { ...typography.captionStrong, color: colors.textMuted, marginBottom: spacing.xs },
  input: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    color: colors.text,
    ...typography.body,
    marginBottom: spacing.lg,
  },
  sectionTitle: { ...typography.label, marginTop: spacing.md, marginBottom: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  catName: { ...typography.body, color: colors.text, flex: 1 },
  capInput: {
    width: 100,
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    color: colors.text,
    textAlign: 'right',
    ...typography.body,
  },
  addRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', marginBottom: spacing.lg },
  flex1: { flex: 1, marginBottom: 0 },
  addBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
  },
  addBtnText: { ...typography.bodyStrong, color: colors.text },
  saveBtn: { marginTop: spacing.lg },
});
