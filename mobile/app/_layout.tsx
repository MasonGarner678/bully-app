import React, { useMemo } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import { AchievementProvider } from '@/contexts/AchievementContext';
import { AppearanceProvider, useAppearance } from '@/contexts/AppearanceContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigation() {
  const { palette, isDark } = useAppearance();

  const navTheme = useMemo(
    () => ({
      ...(isDark ? DarkTheme : DefaultTheme),
      dark: isDark,
      colors: {
        ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
        primary: palette.text,
        background: palette.background,
        card: palette.surface,
        text: palette.text,
        border: palette.border,
      },
    }),
    [isDark, palette]
  );

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: palette.background }}>
      <ThemeProvider value={navTheme}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: palette.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ presentation: 'card' }} />
          <Stack.Screen name="modes" options={{ presentation: 'card' }} />
          <Stack.Screen name="finance" options={{ headerShown: false }} />
          <Stack.Screen name="daily-check-in" options={{ presentation: 'modal', animation: 'fade' }} />
          <Stack.Screen name="gym-exercise-search" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        </Stack>
        <StatusBar style={isDark ? 'light' : 'dark'} />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  return (
    <AppearanceProvider>
      <AchievementProvider>
        <RootNavigation />
      </AchievementProvider>
    </AppearanceProvider>
  );
}
