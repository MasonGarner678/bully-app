import { View, Text, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/shared/ui/buttons';
import { OnboardingStepDots } from '@/features/auth/components/onboarding-step-dots';
import { theme } from '@/shared/theme/theme';
import { persistAppModeForModeId } from '@/theme';
import { setOnboardingDone, setSelectedModeId, setBullyIntensity } from '@/shared/services/storage';
import type { ModeId } from '@/shared/data/modes';
import type { BullyIntensity } from '@/shared/services/storage';

const { colors, spacing, typography } = theme;

export default function FinishScreen() {
  const router = useRouter();
  const { modeId, intensity } = useLocalSearchParams<{ modeId: string; intensity: string }>();

  const handleEnter = async () => {
    const mid = (modeId ?? 'gym') as ModeId;
    const int = (intensity === 'light' || intensity === 'medium' || intensity === 'ruthless'
      ? intensity
      : 'medium') as BullyIntensity;
    await Promise.all([
      setOnboardingDone(true),
      setSelectedModeId(mid),
      persistAppModeForModeId(mid),
      setBullyIntensity(int),
    ]);
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <OnboardingStepDots step={4} total={4} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>You&apos;re set.</Text>
        <Text style={styles.subtitle}>No excuses.</Text>
        <Text style={styles.body}>
          Get to work. We&apos;ll track your progress and keep you accountable.
        </Text>
      </View>
      <View style={styles.footer}>
        <PrimaryButton title="Enter Bully" onPress={handleEnter} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  top: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  content: { flex: 1, padding: spacing.lg, justifyContent: 'center' },
  title: { ...typography.hero, color: colors.text, letterSpacing: -0.5, marginBottom: spacing.xs },
  subtitle: { ...typography.h2, color: colors.accent, marginBottom: spacing.lg },
  body: { ...typography.body, color: colors.textSecondary, lineHeight: 24 },
  footer: { padding: spacing.lg, paddingBottom: spacing.xl },
});
