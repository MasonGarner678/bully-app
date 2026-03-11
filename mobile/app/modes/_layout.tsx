import { Stack } from 'expo-router';

export default function ModesLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#0a0a0b' },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="[mode]" />
    </Stack>
  );
}
