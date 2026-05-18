import React from 'react';
import { ScrollView, View, Text, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import { MODES } from '@/shared/data/modes';
import type { ModeId } from '@/shared/data/modes';
import { useAppearance } from '@/shared/contexts/AppearanceContext';
import { useStoredPreferences } from '@/features/auth/hooks/useStoredPreferences';
import { checkSubscription } from '@/features/plus/services/plusService';
import { trackEvent } from '@/shared/services/analytics';

const { spacing, borderRadius, typography, cardShadow } = theme;

const PLUS_ONLY_MODES: ModeId[] = ['discipline', 'confidence'];

const ICON_MAP: Record<string, React.ComponentProps<typeof MaterialIcons>['name']> = {
  fitness: 'fitness-center',
  'attach-money': 'attach-money',
  school: 'school',
  schedule: 'schedule',
  psychology: 'psychology',
};

export default function ModeSelectScreen() {
  const router = useRouter();
  const { palette } = useAppearance();
  const { setSelectedModeId } = useStoredPreferences();

  const handleSelect = async (id: ModeId) => {
    await trackEvent('mode_select_tap', { modeId: id });
    if (PLUS_ONLY_MODES.includes(id)) {
      const sub = await checkSubscription();
      if (!sub.isPlus) {
        await trackEvent('mode_select_plus_gate', { modeId: id });
        router.push('/plus?trigger=modes' as never);
        return;
      }
    }
    await setSelectedModeId(id);
    // Home dashboard is mode-aware — return there instead of a missing detail route.
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={['top']}>
      <Pressable
        onPress={() => router.back()}
        style={styles.backRow}
        hitSlop={8}
      >
        <MaterialIcons name="arrow-back" size={22} color={palette.text} />
        <Text style={[styles.backText, { color: palette.text }]}>Back</Text>
      </Pressable>
      <ScrollView
        style={[styles.scroll, { backgroundColor: palette.background }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
      <View style={styles.header}>
        <Text style={[styles.title, { color: palette.text }]}>Choose your focus</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Pick the area you want to get bullied in.
        </Text>
      </View>

      {MODES.map((mode) => {
        const iconName = ICON_MAP[mode.icon] ?? 'circle';
        const plusLocked = PLUS_ONLY_MODES.includes(mode.id);
        return (
          <Pressable
            key={mode.id}
            onPress={() => void handleSelect(mode.id)}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: palette.card, borderColor: palette.border },
              pressed && styles.cardPressed,
            ]}
          >
            <View style={[styles.iconWrap, { backgroundColor: mode.color + '20' }]}>
              <MaterialIcons name={iconName} size={24} color={mode.color} />
            </View>
            <View style={styles.cardContent}>
              <View style={styles.titleRow}>
                <Text style={[styles.cardTitle, { color: palette.text }]}>{mode.title}</Text>
                {plusLocked ? (
                  <View style={[styles.plusPill, { borderColor: palette.border }]}>
                    <MaterialIcons name="workspace-premium" size={14} color={palette.tabActive} />
                    <Text style={[styles.plusPillText, { color: palette.tabActive }]}>Plus</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.cardDesc, { color: palette.textSecondary }]}>{mode.shortDescription}</Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color={palette.textMuted} />
          </Pressable>
        );
      })}

      <View style={styles.bottomSpacer} />
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  backText: { ...typography.bodyStrong },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxl },
  header: { marginBottom: spacing.section },
  title: { ...typography.h1 },
  subtitle: { ...typography.body, marginTop: spacing.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    ...cardShadow,
  },
  cardPressed: { opacity: 0.92 },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  cardContent: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  plusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  plusPillText: { ...typography.caption, fontSize: 10, fontWeight: '700' },
  cardTitle: { ...typography.bodyStrong },
  cardDesc: { ...typography.caption, marginTop: 4 },
  bottomSpacer: { height: spacing.xxl },
});
