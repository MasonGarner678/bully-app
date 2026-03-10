import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView } from 'react-native';
import { Card, Button } from '@/components';
import { colors, spacing, typography } from '@/theme/colors';
import { logFinanceEntry, getFinanceLogsByDateRange } from '@/services/api';
import { todayString } from '@/utils/streakCalculator';

interface FinanceModeScreenProps {
  userId: string;
  onBack: () => void;
}

const DEFAULT_WEEKLY_GOAL = 100;

export function FinanceModeScreen({ userId, onBack }: FinanceModeScreenProps) {
  const [amountSaved, setAmountSaved] = useState('');
  const [weeklyGoal, setWeeklyGoal] = useState(String(DEFAULT_WEEKLY_GOAL));
  const [entryDate, setEntryDate] = useState(todayString());
  const [recentLogs, setRecentLogs] = useState<{ entry_date: string; amount_saved: number }[]>([]);

  useEffect(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 30);
    getFinanceLogsByDateRange(
      userId,
      start.toISOString().slice(0, 10),
      end.toISOString().slice(0, 10)
    ).then((logs) => {
      setRecentLogs(logs.map((l) => ({ entry_date: l.entry_date, amount_saved: Number(l.amount_saved) })));
    });
  }, [userId]);

  const handleLog = async () => {
    const amount = parseFloat(amountSaved);
    const goal = parseFloat(weeklyGoal);
    if (isNaN(amount) || amount < 0 || isNaN(goal) || goal <= 0) return;
    await logFinanceEntry({
      amount_saved: amount,
      weekly_goal: goal,
      entry_date: entryDate,
    });
    setRecentLogs((prev) => [...prev, { entry_date: entryDate, amount_saved: amount }]);
    setAmountSaved('');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Button title="← Back" variant="ghost" onPress={onBack} style={styles.back} />

      <Text style={styles.title}>Finance Mode</Text>
      <Text style={styles.rule}>
        Set a weekly savings goal and log what you save. No streaks — just progress.
      </Text>

      <Card style={styles.formCard}>
        <Text style={styles.formTitle}>Log savings</Text>
        <TextInput
          style={styles.input}
          placeholder="Amount saved ($)"
          placeholderTextColor={colors.textSecondary}
          value={amountSaved}
          onChangeText={setAmountSaved}
          keyboardType="decimal-pad"
        />
        <TextInput
          style={styles.input}
          placeholder="Weekly goal ($)"
          placeholderTextColor={colors.textSecondary}
          value={weeklyGoal}
          onChangeText={setWeeklyGoal}
          keyboardType="decimal-pad"
        />
        <Text style={styles.dateLabel}>Date: {entryDate}</Text>
        <Button title="Log entry" onPress={handleLog} />
      </Card>

      {recentLogs.length > 0 ? (
        <Card style={styles.recentCard}>
          <Text style={styles.recentTitle}>Recent entries</Text>
          {recentLogs.slice(0, 10).map((log, i) => (
            <View key={i} style={styles.recentRow}>
              <Text style={styles.recentDate}>{log.entry_date}</Text>
              <Text style={styles.recentAmount}>${log.amount_saved.toFixed(2)}</Text>
            </View>
          ))}
        </Card>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  back: { alignSelf: 'flex-start', marginBottom: spacing.md },
  title: { ...typography.title, color: colors.text, marginBottom: spacing.xs },
  rule: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg },
  formCard: { marginBottom: spacing.lg },
  formTitle: { ...typography.subtitle, marginBottom: spacing.md },
  input: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dateLabel: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.md },
  recentCard: { marginTop: spacing.lg },
  recentTitle: { ...typography.subtitle, marginBottom: spacing.md },
  recentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  recentDate: { ...typography.body, color: colors.text },
  recentAmount: { ...typography.body, color: colors.success },
});
