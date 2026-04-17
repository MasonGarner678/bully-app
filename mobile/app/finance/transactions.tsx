import React, { useMemo, useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FinanceTransactionRow } from '@/features/finance/components';
import { useFinance } from '@/features/finance/hooks/useFinance';
import { theme } from '@/shared/theme/theme';
import { useAppearance } from '@/shared/contexts/AppearanceContext';

const { spacing, typography } = theme;

export default function TransactionsScreen() {
  const router = useRouter();
  const { palette } = useAppearance();
  const { state, loading, categoryName, deleteExpense, refresh } = useFinance();
  const [query, setQuery] = useState('');

  const sorted = useMemo(() => {
    if (!state) return [];
    return state.expenses.slice().sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
    });
  }, [state]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter((e) => {
      const cat = categoryName(e.categoryId).toLowerCase();
      const desc = (e.description ?? '').toLowerCase();
      const merch = (e.merchant ?? '').toLowerCase();
      const amt = String(e.amount);
      return q.split(/\s+/).every((w) => cat.includes(w) || desc.includes(w) || merch.includes(w) || amt.includes(w));
    });
  }, [sorted, query, categoryName]);

  const confirmDelete = useCallback(
    (id: string) => {
      Alert.alert('Delete this expense?', 'No undo. Your budget math updates immediately.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteExpense(id);
            await refresh();
          },
        },
      ]);
    },
    [deleteExpense, refresh]
  );

  if (loading || !state) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
        <Text style={[styles.muted, { color: palette.textMuted }]}>Loading…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <MaterialIcons name="arrow-back" size={24} color={palette.text} />
        </Pressable>
        <Text style={[styles.title, { color: palette.text }]}>Transactions</Text>
      </View>
      <View style={[styles.searchWrap, { borderColor: palette.border, backgroundColor: palette.card }]}>
        <MaterialIcons name="search" size={20} color={palette.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search amount, category, note, merchant…"
          placeholderTextColor={palette.textMuted}
          style={[styles.searchInput, { color: palette.text }]}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {query.length > 0 ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8}>
            <MaterialIcons name="close" size={20} color={palette.textMuted} />
          </Pressable>
        ) : null}
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {filtered.length === 0 ? (
          <Text style={[styles.empty, { color: palette.textSecondary }]}>
            {sorted.length === 0
              ? 'Nothing logged yet. Add an expense before the guilt fades.'
              : 'No matches — try a different search.'}
          </Text>
        ) : (
          filtered.map((e) => (
            <FinanceTransactionRow
              key={e.id}
              amount={e.amount}
              categoryLabel={categoryName(e.categoryId)}
              title={e.description ?? categoryName(e.categoryId)}
              dateStr={e.date}
              tag={e.tag}
              merchant={e.merchant}
              sourceType={e.sourceType ?? 'manual'}
              palette={palette}
              onPress={() =>
                router.push(`/finance/add-expense?id=${encodeURIComponent(e.id)}` as never)
              }
              onSwipeDelete={() => confirmDelete(e.id)}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  back: { padding: spacing.xs },
  title: { ...typography.h2, flex: 1 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    paddingVertical: 4,
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  muted: { ...typography.body, padding: spacing.lg },
  empty: { ...typography.body, paddingVertical: spacing.xl },
});
