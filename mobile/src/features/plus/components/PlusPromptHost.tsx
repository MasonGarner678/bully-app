/**
 * TODO: Rich Plus upsell modal with trigger-specific copy.
 */
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { subscribePlusPrompt, type PlusPromptTrigger } from '@/features/plus/plusEvents';
import { useAppearance } from '@/shared/contexts/AppearanceContext';
import { spacing, typography } from '@/shared/theme/theme';

const COPY: Record<string, { title: string; body: string }> = {
  streak_break: {
    title: 'Streak folded',
    body: 'Plus can help you protect streaks and stay accountable.',
  },
  seven_day: {
    title: '7-day streak',
    body: 'You are building momentum. Unlock deeper Bully Plus tools.',
  },
};

export function PlusPromptHost() {
  const router = useRouter();
  const { palette } = useAppearance();
  const [trigger, setTrigger] = useState<PlusPromptTrigger | null>(null);

  useEffect(() => subscribePlusPrompt((t) => setTrigger(t)), []);

  if (!trigger) return null;

  const copy = COPY[trigger] ?? { title: 'Bully Plus', body: 'Unlock deeper coaching and analytics.' };

  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => setTrigger(null)}>
      <Pressable style={styles.backdrop} onPress={() => setTrigger(null)}>
        <Pressable
          style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}
          onPress={(e) => e.stopPropagation()}
        >
          <Text style={[styles.title, { color: palette.text }]}>{copy.title}</Text>
          <Text style={[styles.body, { color: palette.textSecondary }]}>{copy.body}</Text>
          <View style={styles.actions}>
            <Pressable onPress={() => setTrigger(null)} style={styles.secondaryBtn}>
              <Text style={{ color: palette.textSecondary }}>Not now</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setTrigger(null);
                router.push(`/plus?trigger=${encodeURIComponent(String(trigger))}` as never);
              }}
              style={[styles.primaryBtn, { backgroundColor: palette.tabActive }]}
            >
              <Text style={styles.primaryLabel}>See Plus</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
    padding: spacing.lg,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: { ...typography.h2 },
  body: { ...typography.body, lineHeight: 22 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.md, marginTop: spacing.sm },
  secondaryBtn: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  primaryBtn: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg, borderRadius: 10 },
  primaryLabel: { ...typography.bodyStrong, color: '#fafafa' },
});
