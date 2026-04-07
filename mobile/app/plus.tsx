import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppearance } from '@/shared/contexts/AppearanceContext';
import { theme } from '@/shared/theme/theme';
import {
  PLUS_FEATURE_COPY,
  activatePlusStub,
  checkSubscription,
  deactivatePlus,
} from '@/features/plus/services/plusService';
import type { PlusPromptReason } from '@/features/plus/plusEvents';

const { spacing, typography, borderRadius } = theme;

const PRICING = {
  monthly: { label: 'Monthly', price: '$9.99', period: '/month', savings: null as string | null },
  yearly: { label: 'Yearly', price: '$59.99', period: '/year', savings: 'Best value' },
} as const;

function triggerSubtitle(trigger: string | undefined): string | null {
  switch (trigger as PlusPromptReason | undefined) {
    case 'streak_break':
      return 'Streaks slip. Plus helps you protect the run.';
    case 'seven_day':
      return 'Seven days in — level up before you get comfortable.';
    case 'frequent':
      return 'You keep opening the app. Put that effort behind Plus.';
    case 'modes':
      return 'Unlock every focus lane — not just three.';
    case 'analytics':
      return 'See the full picture behind your discipline score.';
    case 'bank':
      return 'Plus will unlock bank sync and cleaner transaction flow.';
    default:
      return null;
  }
}

export default function PlusPaywallScreen() {
  const router = useRouter();
  const { palette, isDark } = useAppearance();
  const { trigger } = useLocalSearchParams<{ trigger?: string }>();
  const [loading, setLoading] = useState(true);
  const [isPlus, setIsPlus] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('yearly');

  const refresh = useCallback(async () => {
    setLoading(true);
    const s = await checkSubscription();
    setIsPlus(s.isPlus);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onStripeCheckout = useCallback(() => {
    Alert.alert(
      'Stripe checkout',
      `You chose ${selectedPlan === 'yearly' ? 'Yearly' : 'Monthly'}. Native Stripe + Customer Portal will open here.`,
      [{ text: 'OK' }]
    );
  }, [selectedPlan]);

  const onSimulatePurchase = useCallback(async () => {
    await activatePlusStub(selectedPlan);
    await refresh();
    Alert.alert('Plus active (stub)', 'Subscription saved locally for this build.');
  }, [selectedPlan, refresh]);

  const subline = triggerSubtitle(trigger);

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
        <View style={styles.loading}>
          <ActivityIndicator color={palette.tabActive} />
        </View>
      </SafeAreaView>
    );
  }

  if (isPlus) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={styles.closeBtn}>
            <MaterialIcons name="close" size={26} color={palette.text} />
          </Pressable>
        </View>
        <View style={styles.centered}>
          <MaterialIcons name="verified" size={48} color={palette.tabActive} />
          <Text style={[styles.headline, { color: palette.text, marginTop: spacing.md }]}>You&apos;re on Plus</Text>
          <Text style={[styles.body, { color: palette.textSecondary, textAlign: 'center', marginTop: spacing.sm }]}>
            Stripe billing will sync here when connected. Features unlock as we ship them.
          </Text>
          {__DEV__ ? (
            <Pressable
              style={[styles.secondaryCta, { borderColor: palette.border, marginTop: spacing.lg }]}
              onPress={() => {
                void deactivatePlus().then(refresh);
              }}
            >
              <Text style={{ color: palette.textSecondary }}>Remove Plus (dev)</Text>
            </Pressable>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.closeBtn}>
          <MaterialIcons name="close" size={26} color={palette.text} />
        </Pressable>
      </View>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <LinearGradient
          colors={isDark ? ['#1e1b4b', '#312e81'] : ['#eef2ff', '#e0e7ff']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.hero, { borderColor: palette.borderLight }]}
        >
          <Text style={[styles.kicker, { color: isDark ? '#a5b4fc' : '#4338ca' }]}>BULLY PLUS</Text>
          <Text style={[styles.heroTitle, { color: palette.text }]}>
            Discipline or excuses.{'\n'}Pick one.
          </Text>
          {subline ? (
            <Text style={[styles.heroSub, { color: palette.textSecondary }]}>{subline}</Text>
          ) : null}
        </LinearGradient>

        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>INCLUDED</Text>
        <View style={[styles.listCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
          {PLUS_FEATURE_COPY.map((item) => (
            <View key={item.id} style={styles.benefitRow}>
              <View style={[styles.lockIcon, { backgroundColor: palette.surface }]}>
                <MaterialIcons name="lock-open" size={18} color={palette.tabActive} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.benefitTitle, { color: palette.text }]}>{item.title}</Text>
                <Text style={[styles.benefitSub, { color: palette.textSecondary }]}>{item.subtitle}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>PRICING</Text>
        <View style={styles.pricingRow}>
          {(['monthly', 'yearly'] as const).map((key) => {
            const p = PRICING[key];
            const sel = selectedPlan === key;
            return (
              <Pressable
                key={key}
                onPress={() => setSelectedPlan(key)}
                style={[
                  styles.priceCard,
                  {
                    borderColor: sel ? palette.tabActive : palette.border,
                    backgroundColor: sel ? palette.surface : palette.card,
                  },
                ]}
              >
                <Text style={[styles.priceLabel, { color: palette.textMuted }]}>{p.label}</Text>
                <Text style={[styles.priceAmt, { color: palette.text }]}>
                  {p.price}
                  <Text style={[styles.pricePeriod, { color: palette.textSecondary }]}>{p.period}</Text>
                </Text>
                {p.savings ? (
                  <Text style={[styles.savings, { color: palette.tabActive }]}>{p.savings}</Text>
                ) : (
                  <Text style={[styles.savings, { color: 'transparent' }]}> </Text>
                )}
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={[styles.primaryCta, { backgroundColor: palette.tabActive }]}
          onPress={onStripeCheckout}
        >
          <Text style={[styles.primaryCtaText, { color: palette.background }]}>Continue with Stripe</Text>
        </Pressable>

        <Pressable onPress={onStripeCheckout}>
          <Text style={[styles.restore, { color: palette.textSecondary }]}>Restore purchases</Text>
        </Pressable>

        {__DEV__ && Platform.OS !== 'web' ? (
          <Pressable style={[styles.devBtn, { borderColor: palette.border }]} onPress={() => void onSimulatePurchase()}>
            <Text style={{ color: palette.textMuted, fontSize: 12 }}>Simulate purchase (dev)</Text>
          </Pressable>
        ) : null}

        <Text style={[styles.legal, { color: palette.textMuted }]}>
          Payment processing by Stripe. Subscriptions renew until canceled. Terms & privacy apply when live.
        </Text>
        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: spacing.sm },
  closeBtn: { padding: spacing.sm },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  hero: {
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
  },
  kicker: { ...typography.label, marginBottom: spacing.sm },
  heroTitle: { ...typography.h1, fontSize: 28, lineHeight: 34 },
  heroSub: { ...typography.body, marginTop: spacing.md, lineHeight: 22 },
  sectionLabel: { ...typography.label, marginBottom: spacing.sm, marginTop: spacing.sm },
  listCard: { borderRadius: borderRadius.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.lg },
  benefitRow: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.md, alignItems: 'flex-start' },
  lockIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  benefitTitle: { ...typography.bodyStrong, fontSize: 16 },
  benefitSub: { ...typography.caption, marginTop: 4, lineHeight: 18 },
  pricingRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  priceCard: {
    flex: 1,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    padding: spacing.md,
    minHeight: 112,
  },
  priceLabel: { ...typography.caption, marginBottom: spacing.xs },
  priceAmt: { ...typography.h2, fontSize: 22 },
  pricePeriod: { ...typography.caption, fontWeight: '400' },
  savings: { ...typography.caption, marginTop: spacing.sm, fontWeight: '600' },
  primaryCta: {
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  primaryCtaText: { ...typography.bodyStrong, fontSize: 17 },
  restore: { textAlign: 'center', ...typography.body, marginBottom: spacing.lg },
  devBtn: { alignSelf: 'center', padding: spacing.sm, borderWidth: 1, borderRadius: borderRadius.sm, marginBottom: spacing.md },
  legal: { ...typography.caption, textAlign: 'center', lineHeight: 18 },
  centered: { flex: 1, padding: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  headline: { ...typography.h2 },
  body: { ...typography.body },
  secondaryCta: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg, borderRadius: borderRadius.md, borderWidth: 1 },
});
