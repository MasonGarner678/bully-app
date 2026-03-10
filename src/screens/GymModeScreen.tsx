import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView } from 'react-native';
import { Card, Button, Calendar } from '@/components';
import { colors, spacing, typography } from '@/theme/colors';
import { useStreaks } from '@/hooks/useStreaks';
import { getWorkoutsByDateRange } from '@/services/api';
import { todayString } from '@/utils/streakCalculator';

interface GymModeScreenProps {
  userId: string;
  onBack: () => void;
}

export function GymModeScreen({ userId, onBack }: GymModeScreenProps) {
  const [workoutName, setWorkoutName] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [markedDates, setMarkedDates] = useState<string[]>([]);
  const { logWorkout, gymStreak } = useStreaks(userId);

  useEffect(() => {
    const start = new Date();
    start.setMonth(start.getMonth() - 1);
    const end = new Date();
    const startStr = start.toISOString().slice(0, 10);
    const endStr = end.toISOString().slice(0, 10);
    getWorkoutsByDateRange(userId, startStr, endStr).then((workouts) => {
      const dates = [...new Set(workouts.map((w) => w.workout_date))];
      setMarkedDates(dates);
    });
  }, [userId]);

  const handleLog = async () => {
    if (!workoutName.trim()) return;
    await logWorkout(workoutName.trim(), selectedDate, notes.trim() || undefined);
    setMarkedDates((prev) => (prev.includes(selectedDate) ? prev : [...prev, selectedDate]));
    setWorkoutName('');
    setNotes('');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Button title="← Back" variant="ghost" onPress={onBack} style={styles.back} />

      <Text style={styles.title}>Gym Mode</Text>
      <Text style={styles.rule}>Log a workout each day to keep your streak.</Text>

      <Card style={styles.streakCard}>
        <Text style={styles.streakLabel}>Current streak</Text>
        <Text style={styles.streakValue}>{gymStreak.current} days</Text>
      </Card>

      <Calendar
        markedDates={markedDates}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />

      <Card style={styles.formCard}>
        <Text style={styles.formTitle}>Log workout</Text>
        <TextInput
          style={styles.input}
          placeholder="Workout name"
          placeholderTextColor={colors.textSecondary}
          value={workoutName}
          onChangeText={setWorkoutName}
        />
        <TextInput
          style={[styles.input, styles.notes]}
          placeholder="Notes (optional)"
          placeholderTextColor={colors.textSecondary}
          value={notes}
          onChangeText={setNotes}
          multiline
        />
        <Button title="Log workout" onPress={handleLog} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  back: { alignSelf: 'flex-start', marginBottom: spacing.md },
  title: { ...typography.title, color: colors.text, marginBottom: spacing.xs },
  rule: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg },
  streakCard: { marginBottom: spacing.lg },
  streakLabel: { ...typography.label, color: colors.textSecondary },
  streakValue: { ...typography.title, color: colors.primary, marginTop: spacing.xs },
  formCard: { marginTop: spacing.lg },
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
  notes: { minHeight: 80 },
});
