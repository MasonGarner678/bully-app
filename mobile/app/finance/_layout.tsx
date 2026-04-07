import { Stack } from 'expo-router';

export default function FinanceLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#0a0a0b' },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="add-expense" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="add-income" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="add-subscription" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="budget" />
      <Stack.Screen name="transactions" />
      <Stack.Screen name="check-in" options={{ presentation: 'modal', animation: 'fade' }} />
      <Stack.Screen name="shopping-list" />
    </Stack>
  );
}
