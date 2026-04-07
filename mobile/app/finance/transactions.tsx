import React, { useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FinanceTransactionRow } from '@/features/finance/components';
import { useFinance } from '@/features/finance/hooks/useFinance';
import { theme } from '@/shared/theme/theme';

const { colors, spacing, typography } = theme;

export default function TransactionsScreen() {
  const router = useRouter();
  const { state, loading, categoryName, deleteExpense, refresh } = useFinance();

  const sorted = useMemo(() => {
    if (!state) return [];
    return state.expenses.slice().sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
    });
  }, [state]);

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
      <SafeAreaView style={styles.safe} edges={['top']}>
        <Text style={styles.muted}>Loading…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <MaterialIcons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.title}>Transactions</Text>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {sorted.length === 0 ? (
          <Text style={styles.empty}>Nothing logged yet. Add an expense before the guilt fades.</Text>
        ) : (
          sorted.map((e) => (
            <FinanceTransactionRow
              key={e.id}
              amount={e.amount}
              categoryLabel={categoryName(e.categoryId)}
              title={e.description ?? categoryName(e.categoryId)}
              dateStr={e.date}
              tag={e.tag}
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
  safe: { flex: 1, backgroundColor: colors.background },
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
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  muted: { ...typography.body, color: colors.textMuted, padding: spacing.lg },
  empty: { ...typography.body, color: colors.textSecondary, paddingVertical: spacing.xl },
});
