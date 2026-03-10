import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Button, ModeSelector } from '@/components';
import { colors, spacing, typography } from '@/theme/colors';
import type { ModeType } from '@/types/modeTypes';

interface OnboardingScreenProps {
  onComplete: (selectedModes: ModeType[]) => void;
}

const MODES: ModeType[] = ['student', 'gym', 'finance'];
const MODE_LABELS: Record<ModeType, string> = {
  student: 'Student',
  gym: 'Gym',
  finance: 'Finance',
};

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [selected, setSelected] = useState<Set<ModeType>>(new Set());

  const toggle = (mode: ModeType) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(mode)) next.delete(mode);
      else next.add(mode);
      return next;
    });
  };

  const handleComplete = () => {
    onComplete(Array.from(selected));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>What do you want to crush?</Text>
      <Text style={styles.subtitle}>Pick at least one. We'll keep you honest.</Text>

      <View style={styles.chips}>
        {MODES.map((mode) => (
          <Button
            key={mode}
            title={MODE_LABELS[mode]}
            onPress={() => toggle(mode)}
            variant={selected.has(mode) ? 'primary' : 'outline'}
            style={styles.chip}
          />
        ))}
      </View>

      <Button
        title="Let's go"
        onPress={handleComplete}
        disabled={selected.size === 0}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xl,
    justifyContent: 'center',
  },
  title: {
    ...typography.title,
    fontSize: 26,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  chips: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  chip: {
    marginBottom: spacing.sm,
  },
  button: {
    marginTop: spacing.lg,
  },
});
