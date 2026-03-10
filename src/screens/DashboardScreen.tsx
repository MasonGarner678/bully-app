import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Card, Button, ModeSelector } from '@/components';
import { colors, spacing, typography } from '@/theme/colors';
import type { ModeType } from '@/types/modeTypes';
import type { UserProfile } from '@/types/userTypes';
import { useStreaks } from '@/hooks/useStreaks';
import { getInsult } from '@/utils/insultEngine';

interface DashboardScreenProps {
  user: UserProfile;
  activeModes: ModeType[];
  onSelectMode: (mode: ModeType) => void;
  onOpenSubscription: () => void;
  onOpenProfile: () => void;
}

export function DashboardScreen({
  user,
  activeModes,
  onSelectMode,
  onOpenSubscription,
  onOpenProfile,
}: DashboardScreenProps) {
  const [selectedMode, setSelectedMode] = useState<ModeType | null>(
    activeModes[0] ?? null
  );
  const [dailyInsult, setDailyInsult] = useState<string>('');
  const { studentStreak, gymStreak } = useStreaks(user.id);

  useEffect(() => {
    getInsult(user.insult_level, null).then(setDailyInsult);
  }, [user.insult_level]);

  const streakForMode =
    selectedMode === 'student'
      ? studentStreak.current
      : selectedMode === 'gym'
      ? gymStreak.current
      : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Hey. Don't slack.</Text>
        <Button title="Profile" variant="ghost" onPress={onOpenProfile} />
      </View>

      {dailyInsult ? (
        <Card style={styles.insultCard}>
          <Text style={styles.insultLabel}>Today's dose</Text>
          <Text style={styles.insult}>{dailyInsult}</Text>
        </Card>
      ) : null}

      <ModeSelector
        selectedMode={selectedMode}
        onSelect={(m) => {
          setSelectedMode(m);
          onSelectMode(m);
        }}
        activeModes={activeModes}
      />

      {selectedMode && streakForMode !== null ? (
        <Card style={styles.streakCard}>
          <Text style={styles.streakLabel}>Current streak</Text>
          <Text style={styles.streakValue}>{streakForMode} days</Text>
        </Card>
      ) : null}

      {selectedMode === 'finance' ? (
        <Card>
          <Text style={styles.modeHint}>
            Finance mode tracks weekly savings. No streaks — just progress.
          </Text>
        </Card>
      ) : null}

      {!user.bully_plus_active && (
        <Card style={styles.plusCard}>
          <Text style={styles.plusTitle}>Bully+</Text>
          <Text style={styles.plusText}>
            Streak saves, more insults, budgeting customization.
          </Text>
          <Button title="View plans" onPress={onOpenSubscription} style={styles.plusButton} />
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  greeting: {
    ...typography.title,
    color: colors.text,
  },
  insultCard: {
    marginBottom: spacing.lg,
    backgroundColor: colors.warning + '20',
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  insultLabel: {
    ...typography.label,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  insult: {
    ...typography.body,
    color: colors.text,
    fontStyle: 'italic',
  },
  streakCard: {
    marginTop: spacing.lg,
  },
  streakLabel: {
    ...typography.label,
    color: colors.textSecondary,
  },
  streakValue: {
    ...typography.title,
    color: colors.primary,
    marginTop: spacing.xs,
  },
  modeHint: {
    ...typography.body,
    color: colors.textSecondary,
  },
  plusCard: {
    marginTop: spacing.xl,
    backgroundColor: colors.accent + '15',
  },
  plusTitle: {
    ...typography.subtitle,
    color: colors.accent,
    marginBottom: spacing.sm,
  },
  plusText: {
    ...typography.body,
    color: colors.text,
    marginBottom: spacing.md,
  },
  plusButton: {
    alignSelf: 'flex-start',
  },
});
