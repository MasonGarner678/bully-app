import React from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { usePlusAccess } from '@/features/plus/hooks/usePlusAccess';
import type { PlusFeatureId } from '@/features/plus/services/plusService';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';

const { spacing, typography, borderRadius } = theme;

type Props = {
  featureId: PlusFeatureId;
  palette: AppearancePalette;
  accentColor: string;
  children: React.ReactNode;
  /** Shown when not Plus (compact). */
  fallback?: React.ReactNode;
};

/**
 * Gates children behind Plus. Base app stays usable — show fallback or upgrade CTA.
 */
export function PlusFeatureGate({ featureId, palette, accentColor, children, fallback }: Props) {
  void featureId;
  const { isPlus, loading } = usePlusAccess();
  const router = useRouter();

  if (loading) {
    return (
      <View style={styles.pad}>
        <ActivityIndicator color={accentColor} />
      </View>
    );
  }

  if (isPlus) return <>{children}</>;

  if (fallback) return <>{fallback}</>;

  return (
    <View style={[styles.box, { borderColor: palette.border, backgroundColor: palette.card }]}>
      <Text style={[styles.title, { color: palette.text }]}>Plus feature</Text>
      <Text style={[styles.sub, { color: palette.textSecondary }]}>
        Unlock with Bully Plus — deeper analytics and AI coaching.
      </Text>
      <Pressable
        onPress={() => router.push('/plus?trigger=analytics' as never)}
        style={[styles.cta, { backgroundColor: accentColor }]}
      >
        <Text style={styles.ctaLabel}>See Plus</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { padding: spacing.md },
  box: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: { ...typography.bodyStrong },
  sub: { ...typography.caption, lineHeight: 20 },
  cta: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    marginTop: spacing.xs,
  },
  ctaLabel: { ...typography.captionStrong, color: '#0a0a0b' },
});
