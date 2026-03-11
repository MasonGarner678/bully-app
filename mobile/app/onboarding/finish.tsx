import { View, Text, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/components/buttons';
import { OnboardingStepDots } from '@/components/onboarding-step-dots';
import { theme } from '@/lib/theme';
import { setOnboardingDone, setSelectedModeId, setBullyIntensity } from '@/lib/storage';
import type { ModeId } from '@/data/modes';
import type { BullyIntensity } from '@/lib/storage';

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
        <Text style={styles.title}>You're set.</Text>
        <Text style={styles.subtitle}>No excuses.</Text>
        <Text style={styles.body}>
          Get to work. We'll track your progress and keep you accountable.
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
