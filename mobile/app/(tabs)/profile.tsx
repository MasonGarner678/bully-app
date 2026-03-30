import { ScrollView, View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { SecondaryButton } from '@/components/buttons';
import { theme } from '@/lib/theme';
import { useStoredPreferences } from '@/hooks/useStoredPreferences';
import { getModeById } from '@/data/modes';
import { useAppearance } from '@/contexts/AppearanceContext';

const { colors, spacing, typography } = theme;

export default function ProfileScreen() {
  const router = useRouter();
  const { palette } = useAppearance();
  const { selectedModeId, bullyIntensity, isLoading } = useStoredPreferences();
  const mode = getModeById(selectedModeId);
  const modeLabel = mode?.title ?? selectedModeId;
  const intensityLabel =
    bullyIntensity.charAt(0).toUpperCase() + bullyIntensity.slice(1);

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={[styles.loadingText, { color: palette.textMuted }]}>Loading…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <ScrollView
        style={[styles.scroll, { backgroundColor: palette.background }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: palette.text }]}>Profile</Text>
          <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
            Your setup. Your standards.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>FOCUS MODE</Text>
          <Text style={[styles.sectionValue, { color: palette.text }]}>{modeLabel}</Text>
          <SecondaryButton
            title="Change mode"
            onPress={() => router.push('/modes')}
            labelColor={palette.text}
            style={{ borderColor: palette.border }}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>BULLY INTENSITY</Text>
          <Text style={[styles.sectionValue, { color: palette.text }]}>{intensityLabel}</Text>
          <Text style={[styles.hint, { color: palette.textSecondary }]}>Light · Medium · Ruthless</Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>NOTIFICATIONS</Text>
          <Text style={[styles.hint, { color: palette.textSecondary }]}>Coming soon</Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>PREMIUM</Text>
          <Text style={[styles.hint, { color: palette.textSecondary }]}>Coming soon</Text>
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingText: {
    ...typography.body,
    color: colors.textMuted,
  },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: 40 },
  header: { marginBottom: spacing.section },
  title: {
    ...typography.h1,
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  section: { marginBottom: spacing.section },
  sectionLabel: {
    ...typography.label,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  sectionValue: {
    ...typography.bodyStrong,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  hint: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  bottomSpacer: { height: spacing.xxl },
});
