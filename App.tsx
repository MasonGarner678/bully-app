import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { AppNavigator } from '@/navigation/AppNavigator';
import { ConfigErrorScreen } from '@/screens/ConfigErrorScreen';
import { validateSupabaseEnv } from '@/config/supabaseEnv';

export default function App() {
  const env = validateSupabaseEnv();

  if (!env.valid) {
    return <ConfigErrorScreen message={env.message ?? 'Invalid Supabase configuration.'} />;
  }

  return (
    <NavigationContainer>
      <AppNavigator />
    </NavigationContainer>
  );
}
