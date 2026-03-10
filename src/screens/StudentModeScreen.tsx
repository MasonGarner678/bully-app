import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView } from 'react-native';
import { Card, Button, Calendar } from '@/components';
import { colors, spacing, typography } from '@/theme/colors';
import { useStreaks } from '@/hooks/useStreaks';
import { getStudySessionsByDateRange } from '@/services/api';
import { todayString } from '@/utils/streakCalculator';

interface StudentModeScreenProps {
  userId: string;
  onBack: () => void;
}

export function StudentModeScreen({ userId, onBack }: StudentModeScreenProps) {
  const [subject, setSubject] = useState('');
  const [duration, setDuration] = useState('');
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [markedDates, setMarkedDates] = useState<string[]>([]);
  const { logStudy, studentStreak } = useStreaks(userId);

  useEffect(() => {
    const start = new Date();
    start.setMonth(start.getMonth() - 1);
    const end = new Date();
    const startStr = start.toISOString().slice(0, 10);
    const endStr = end.toISOString().slice(0, 10);
    getStudySessionsByDateRange(userId, startStr, endStr).then((sessions) => {
      const dates = [...new Set(sessions.map((s) => s.session_date))];
      setMarkedDates(dates);
    });
  }, [userId]);

  const handleLog = async () => {
    const mins = parseInt(duration, 10);
    if (!subject.trim() || isNaN(mins) || mins <= 0) return;
    await logStudy(subject.trim(), mins, selectedDate);
    setMarkedDates((prev) => (prev.includes(selectedDate) ? prev : [...prev, selectedDate]));
    setSubject('');
    setDuration('');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Button title="← Back" variant="ghost" onPress={onBack} style={styles.back} />

      <Text style={styles.title}>Student Mode</Text>
      <Text style={styles.rule}>Log one study session per day to keep your streak.</Text>

      <Card style={styles.streakCard}>
        <Text style={styles.streakLabel}>Current streak</Text>
        <Text style={styles.streakValue}>{studentStreak.current} days</Text>
      </Card>

      <Calendar
        markedDates={markedDates}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
      />

      <Card style={styles.formCard}>
        <Text style={styles.formTitle}>Log study session</Text>
        <TextInput
          style={styles.input}
          placeholder="Subject"
          placeholderTextColor={colors.textSecondary}
          value={subject}
          onChangeText={setSubject}
        />
        <TextInput
          style={styles.input}
          placeholder="Duration (minutes)"
          placeholderTextColor={colors.textSecondary}
          value={duration}
          onChangeText={setDuration}
          keyboardType="number-pad"
        />
        <Button title="Log session" onPress={handleLog} />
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
});
