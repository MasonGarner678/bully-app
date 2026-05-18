/**
 * Bully Plus screen — subscription status and feature overview.
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton, AppCard } from '@/components/primitives';
import { usePlusAccess } from '@/features/plus/hooks/usePlusAccess';
import { useTheme } from '@/theme';

const FEATURES = [
  'AI-powered roasts tuned to you',
  'Streak protection & recovery',
  'Advanced analytics & trends',
  'Discipline & Confidence focus modes',
  'Deeper themes & widgets',
  'Bank sync & money coach (coming)',
] as const;

export default function PlusScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { trigger } = useLocalSearchParams<{ trigger?: string }>();
  const { isPlus, loading, state } = usePlusAccess();

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.colors.background }]}
      edges={['top', 'bottom']}
    >
      <Stack.Screen options={{ headerShown: false, presentation: 'modal' }} />

      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <MaterialIcons name="close" size={26} color={theme.colors.text} />
        </Pressable>
        <Text style={[theme.typography.h2, { color: theme.colors.text, flex: 1 }]}>
          Bully Plus
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <ActivityIndicator color={theme.colors.accent} style={styles.loader} />
        ) : (
          <AppCard variant="accent">
            <Text style={[theme.typography.label, { color: theme.colors.accent }]}>
              {isPlus ? 'ACTIVE' : 'UPGRADE'}
            </Text>
            <Text
              style={[
                theme.typography.h1,
                { color: theme.colors.text, marginTop: 6 },
              ]}
            >
              {isPlus ? 'Plus is live' : 'Unlock the heavy artillery'}
            </Text>
            {trigger ? (
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary, marginTop: 4 },
                ]}
              >
                Opened from: {trigger.replace(/_/g, ' ')}
              </Text>
            ) : null}
            {isPlus && state && state.plan !== 'none' ? (
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary, marginTop: 8 },
                ]}
              >
                Plan: {state.plan}
                {state.renewsAt ? ` · renews ${state.renewsAt.slice(0, 10)}` : ''}
              </Text>
            ) : null}
          </AppCard>
        )}

        <AppCard variant="elevated" style={styles.featureCard}>
          {FEATURES.map((line) => (
            <View key={line} style={styles.featureRow}>
              <MaterialIcons
                name="check-circle"
                size={18}
                color={theme.colors.accent}
              />
              <Text
                style={[
                  theme.typography.body,
                  { color: theme.colors.textSecondary, flex: 1 },
                ]}
              >
                {line}
              </Text>
            </View>
          ))}
        </AppCard>

        {!isPlus ? (
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textMuted, textAlign: 'center' },
            ]}
          >
            Checkout via Stripe is coming soon. Dev builds may use stub unlock.
          </Text>
        ) : null}

        <AppButton variant="secondary" onPress={() => router.back()}>
          {isPlus ? 'Done' : 'Not now'}
        </AppButton>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  scroll: { padding: 20, paddingBottom: 40, gap: 16 },
  loader: { marginVertical: 24 },
  featureCard: { gap: 10 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
