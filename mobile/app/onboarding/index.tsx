import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/shared/ui/buttons';
import { OnboardingStepDots } from '@/features/auth/components/onboarding-step-dots';
import { theme } from '@/shared/theme/theme';

const { colors, spacing, typography } = theme;

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <OnboardingStepDots step={1} total={4} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>Bully</Text>
        <Text style={styles.subtitle}>This isn&apos;t gentle motivation.</Text>
        <Text style={styles.body}>
          This app is for accountability. You pick a focus. You track progress. When you slip, you get called out. No coddling.
        </Text>
        <Text style={styles.body}>
          Progress matters. Excuses don&apos;t.
        </Text>
      </View>
      <View style={styles.footer}>
        <PrimaryButton title="I&apos;m in" onPress={() => router.push('/onboarding/focus')} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  top: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  content: { flex: 1, padding: spacing.lg, justifyContent: 'center' },
  title: {
    ...typography.hero,
    color: colors.text,
    letterSpacing: -0.5,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.h2,
    color: colors.accent,
    marginBottom: spacing.lg,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 24,
    marginBottom: spacing.md,
  },
  footer: { padding: spacing.lg, paddingBottom: spacing.xl },
});
