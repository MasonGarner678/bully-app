import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/components/buttons';
import { OnboardingStepDots } from '@/components/onboarding-step-dots';
import { theme } from '@/lib/theme';
import type { BullyIntensity } from '@/lib/storage';

const { colors, spacing, borderRadius, typography } = theme;

const INTENSITIES: { id: BullyIntensity; label: string; description: string }[] = [
  { id: 'light', label: 'Light', description: 'Firm but fair. A nudge, not a shove.' },
  { id: 'medium', label: 'Medium', description: 'Direct and demanding. No sugarcoating.' },
  { id: 'ruthless', label: 'Ruthless', description: 'Full accountability. No excuses tolerated.' },
];

export default function IntensityScreen() {
  const router = useRouter();
  const { modeId } = useLocalSearchParams<{ modeId: string }>();
  const selectedModeId = modeId ?? 'gym';

  const handleFinish = (intensity: BullyIntensity) => {
    router.push({
      pathname: '/onboarding/finish',
      params: { modeId: selectedModeId, intensity },
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <OnboardingStepDots step={3} total={4} />
      </View>
      <View style={styles.header}>
        <Text style={styles.title}>How hard do you want it?</Text>
        <Text style={styles.subtitle}>Your bully intensity. You can change this later.</Text>
      </View>

      <View style={styles.options}>
        {INTENSITIES.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => handleFinish(item.id)}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          >
            <Text style={styles.cardLabel}>{item.label}</Text>
            <Text style={styles.cardDesc}>{item.description}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  top: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  header: { padding: spacing.lg, paddingBottom: spacing.md },
  title: { ...typography.h1, color: colors.text },
  subtitle: { ...typography.body, color: colors.textSecondary, marginTop: spacing.xs },
  options: { padding: spacing.lg, gap: spacing.sm },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardPressed: { opacity: 0.9 },
  cardLabel: { ...typography.h3, color: colors.text, marginBottom: spacing.xs },
  cardDesc: { ...typography.caption, color: colors.textSecondary },
});
