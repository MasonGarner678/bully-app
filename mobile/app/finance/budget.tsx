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
import { PrimaryButton } from '@/shared/ui/buttons';
import { useFinance } from '@/features/finance/hooks/useFinance';
import { allCategories } from '@/features/finance/services/financeStorage';
import { getModeById } from '@/shared/data/modes';
import { theme } from '@/shared/theme/theme';
import { useAppearance } from '@/shared/contexts/AppearanceContext';

const { spacing, borderRadius, typography } = theme;
const MONEY = getModeById('money');
const ACCENT = MONEY?.secondaryColor ?? MONEY?.color ?? '#22c55e';

export default function BudgetSetupScreen() {
  const router = useRouter();
  const { palette } = useAppearance();
  const { state, loading, setMonthlyBudget, addCustomCategory, refresh } = useFinance();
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
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
        <Text style={[styles.loading, { color: palette.textMuted }]}>Loading…</Text>
      </SafeAreaView>
    );
  }

  const cats = allCategories(state);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.back}>
            <MaterialIcons name="arrow-back" size={24} color={palette.text} />
          </Pressable>
          <Text style={[styles.title, { color: palette.text }]}>Budget & goals</Text>
        </View>

        <ScrollView
          style={[styles.scroll, { backgroundColor: palette.background }]}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.intro, { color: palette.textSecondary }]}>
            Set your monthly ceiling. Category caps are optional — use them as mini-goals.
          </Text>

          <Text style={[styles.label, { color: palette.textMuted }]}>Monthly budget total</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: palette.card,
                borderColor: palette.border,
                color: palette.text,
              },
            ]}
            keyboardType="decimal-pad"
            placeholder="3000"
            placeholderTextColor={palette.textMuted}
            value={total}
            onChangeText={setTotal}
          />

          <Text style={[styles.sectionTitle, { color: ACCENT }]}>CATEGORY CAPS (OPTIONAL)</Text>
          {cats.map((c) => (
            <View key={c.id} style={styles.row}>
              <Text style={[styles.catName, { color: palette.text }]}>
                {c.name}
                {c.isCustom ? ' · custom' : ''}
              </Text>
              <TextInput
                style={[
                  styles.capInput,
                  {
                    backgroundColor: palette.card,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
                keyboardType="decimal-pad"
                placeholder="—"
                placeholderTextColor={palette.textMuted}
                value={caps[c.id] ?? ''}
                onChangeText={(t) => setCaps((prev) => ({ ...prev, [c.id]: t }))}
              />
            </View>
          ))}

          <Text style={[styles.sectionTitle, { color: ACCENT }]}>NEW CUSTOM CATEGORY</Text>
          <View style={styles.addRow}>
            <TextInput
              style={[
                styles.input,
                styles.flex1,
                {
                  backgroundColor: palette.card,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              placeholder="Name"
              placeholderTextColor={palette.textMuted}
              value={newCat}
              onChangeText={setNewCat}
            />
            <Pressable
              onPress={onAddCategory}
              style={[styles.addBtn, { backgroundColor: ACCENT }]}
            >
              <Text style={[styles.addBtnText, { color: '#fafafa' }]}>Add</Text>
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
  safe: { flex: 1 },
  flex: { flex: 1 },
  loading: { ...typography.body, padding: spacing.lg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  back: { padding: spacing.xs },
  title: { ...typography.h2, flex: 1 },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  intro: { ...typography.body, marginBottom: spacing.lg },
  label: { ...typography.captionStrong, marginBottom: spacing.xs },
  input: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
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
  catName: { ...typography.body, flex: 1 },
  capInput: {
    width: 100,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.sm,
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
  addBtnText: { ...typography.bodyStrong },
  saveBtn: { marginTop: spacing.lg },
});
