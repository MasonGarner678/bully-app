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
import { useRouter, useLocalSearchParams } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { PrimaryButton } from '@/shared/ui/buttons';
import { useFinance } from '@/features/finance/hooks/useFinance';
import { getTodayDateStr } from '@/features/dashboard/services/taskStorage';
import { getModeById } from '@/shared/data/modes';
import type { ExpenseTag } from '@/features/finance/types/finance';
import { theme } from '@/shared/theme/theme';
import { useAppearance } from '@/shared/contexts/AppearanceContext';

const { colors, spacing, borderRadius, typography } = theme;
const MONEY = getModeById('money');
const ACCENT = MONEY?.secondaryColor ?? MONEY?.color ?? '#22c55e';

const TAGS: { id: ExpenseTag | 'none'; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'need', label: 'Need' },
  { id: 'want', label: 'Want' },
  { id: 'impulse', label: 'Impulse' },
];

export default function AddExpenseScreen() {
  const router = useRouter();
  const { palette } = useAppearance();
  const { id: editId, categoryId: qCategory, repeat: repeatId } = useLocalSearchParams<{
    id?: string;
    categoryId?: string;
    repeat?: string;
  }>();
  const { categories, addExpense, updateExpense, deleteExpense, state, refresh } = useFinance();

  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'food');
  const [description, setDescription] = useState('');
  const [merchant, setMerchant] = useState('');
  const [dateStr, setDateStr] = useState(getTodayDateStr());
  const [tag, setTag] = useState<ExpenseTag | 'none'>('none');

  useEffect(() => {
    if (categories.length && !categories.find((c) => c.id === categoryId)) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  useEffect(() => {
    if (!editId || !state) return;
    const e = state.expenses.find((x) => x.id === editId);
    if (e) {
      setAmount(String(e.amount));
      setCategoryId(e.categoryId);
      setDescription(e.description ?? '');
      setMerchant(e.merchant ?? '');
      setDateStr(e.date);
      setTag(e.tag ?? 'none');
    }
  }, [editId, state]);

  useEffect(() => {
    if (editId || !state) return;
    if (repeatId) {
      const t = state.expenses.find((x) => x.id === repeatId);
      if (t) {
        setAmount(String(t.amount));
        setCategoryId(t.categoryId);
        setDescription(t.description ?? '');
        setMerchant(t.merchant ?? '');
        setDateStr(getTodayDateStr());
        setTag(t.tag ?? 'none');
      }
      return;
    }
    if (qCategory && categories.some((c) => c.id === qCategory)) {
      setCategoryId(qCategory);
    }
  }, [repeatId, qCategory, state, editId, categories]);

  const onSave = useCallback(async () => {
    const n = parseFloat(amount.replace(/,/g, ''));
    if (Number.isNaN(n) || n < 0) return;
    const tagVal = tag === 'none' ? null : tag;
    const merch = merchant.trim() || undefined;
    if (editId) {
      await updateExpense(editId, {
        amount: n,
        categoryId,
        description: description.trim() || undefined,
        date: dateStr,
        tag: tagVal,
        merchant: merch,
        sourceType: 'manual',
      });
    } else {
      await addExpense({
        amount: n,
        categoryId,
        description: description.trim() || undefined,
        date: dateStr,
        tag: tagVal,
        merchant: merch,
        sourceType: 'manual',
      });
    }
    await refresh();
    router.back();
  }, [amount, categoryId, description, merchant, dateStr, tag, editId, addExpense, updateExpense, refresh, router]);

  const onDelete = useCallback(async () => {
    if (!editId) return;
    await deleteExpense(editId);
    await refresh();
    router.back();
  }, [editId, deleteExpense, refresh, router]);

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
          <Text style={[styles.title, { color: palette.text }]}>
            {editId ? 'Edit expense' : 'Add expense'}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          style={[styles.scroll, { backgroundColor: palette.background }]}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.label, styles.labelFirst, { color: palette.textMuted }]}>Amount</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: palette.card,
                borderColor: palette.border,
                color: palette.text,
              },
            ]}
            placeholder="0.00"
            placeholderTextColor={palette.textMuted}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />

          <Text style={[styles.label, { color: palette.textMuted }]}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
            <View style={styles.chips}>
              {categories.map((c) => {
                const selected = c.id === categoryId;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => setCategoryId(c.id)}
                    style={[
                      styles.chip,
                      { borderColor: palette.border, backgroundColor: palette.surface },
                      selected && { borderColor: ACCENT, backgroundColor: `${ACCENT}22` },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: palette.textSecondary },
                        selected && { color: ACCENT },
                      ]}
                    >
                      {c.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <Text style={[styles.label, { color: palette.textMuted }]}>Description (optional)</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: palette.card,
                borderColor: palette.border,
                color: palette.text,
              },
            ]}
            placeholder="What was it?"
            placeholderTextColor={palette.textMuted}
            value={description}
            onChangeText={setDescription}
          />

          <Text style={[styles.label, { color: palette.textMuted }]}>Merchant (optional)</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: palette.card,
                borderColor: palette.border,
                color: palette.text,
              },
            ]}
            placeholder="Store or payee"
            placeholderTextColor={palette.textMuted}
            value={merchant}
            onChangeText={setMerchant}
          />

          <Text style={[styles.label, { color: palette.textMuted }]}>Date (YYYY-MM-DD)</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: palette.card,
                borderColor: palette.border,
                color: palette.text,
              },
            ]}
            placeholder={getTodayDateStr()}
            placeholderTextColor={palette.textMuted}
            value={dateStr}
            onChangeText={setDateStr}
            autoCapitalize="none"
          />

          <Text style={[styles.label, { color: palette.textMuted }]}>Tag</Text>
          <View style={styles.chips}>
            {TAGS.map((t) => {
              const selected = tag === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setTag(t.id)}
                  style={[
                    styles.chip,
                    { borderColor: palette.border, backgroundColor: palette.surface },
                    selected && { borderColor: ACCENT, backgroundColor: `${ACCENT}22` },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: palette.textSecondary },
                      selected && { color: ACCENT },
                    ]}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <PrimaryButton
            title={editId ? 'Save changes' : 'Log expense'}
            onPress={onSave}
            style={{ ...styles.saveBtn, backgroundColor: ACCENT }}
          />

          {editId ? (
            <Pressable onPress={onDelete} style={styles.deleteBtn}>
              <Text style={styles.deleteText}>Delete entry</Text>
            </Pressable>
          ) : null}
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
  labelFirst: { marginTop: 0 },
  input: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    color: colors.text,
    ...typography.body,
  },
  chipsScroll: { marginBottom: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipText: { ...typography.captionStrong, color: colors.textSecondary },
  saveBtn: { marginTop: spacing.xl },
  deleteBtn: { marginTop: spacing.lg, alignItems: 'center', padding: spacing.md },
  deleteText: { ...typography.body, color: colors.error },
});
