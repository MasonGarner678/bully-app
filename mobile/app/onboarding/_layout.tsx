import { Stack } from 'expo-router';
import { OnboardingGuard } from '@/features/auth/components/onboarding-guard';
import { theme } from '@/shared/theme/theme';

export default function OnboardingLayout() {
  return (
    <OnboardingGuard>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
          gestureEnabled: true,
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="focus" />
        <Stack.Screen name="intensity" />
        <Stack.Screen name="finish" />
      </Stack>
    </OnboardingGuard>
  );
}
