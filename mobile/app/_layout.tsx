import React, { useEffect, useMemo } from 'react';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { SpaceMono_400Regular } from '@expo-google-fonts/space-mono';
import 'react-native-reanimated';
import { AchievementProvider } from '@/features/streaks/contexts/AchievementContext';
import { GymOsProvider } from '@/features/gym/contexts/GymOsContext';
import { AppearanceProvider, useAppearance } from '@/shared/contexts/AppearanceContext';
import { NotificationBootstrap } from '@/shared/components/NotificationBootstrap';
import { AuthBootstrap } from '@/shared/components/AuthBootstrap';
import { PlusPromptHost } from '@/features/plus/components/PlusPromptHost';
import { ThemeProvider } from '@/theme';
import { logger } from '@/shared/services/logger';

SplashScreen.preventAutoHideAsync().catch((error) => logger.debug('rootLayout.preventSplashAutoHide', error));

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
      <NavigationThemeProvider value={navTheme}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: palette.background },
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ presentation: 'card' }} />
          <Stack.Screen name="modes" options={{ presentation: 'card' }} />
          <Stack.Screen name="achievements" options={{ presentation: 'card', animation: 'slide_from_right' }} />
          <Stack.Screen name="finance" options={{ headerShown: false }} />
          <Stack.Screen name="daily-check-in" options={{ presentation: 'modal', animation: 'fade' }} />
          <Stack.Screen name="gym-exercise-search" options={{ presentation: 'card', animation: 'slide_from_right' }} />
          <Stack.Screen name="plus" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="group" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        </Stack>
        <PlusPromptHost />
        <StatusBar style={isDark ? 'light' : 'dark'} />
      </NavigationThemeProvider>
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    SpaceMono_400Regular,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch((error) => logger.debug('rootLayout.hideSplash', error));
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ThemeProvider initialMode="student" initialPreference="system">
      <AppearanceProvider>
        <AchievementProvider>
          <GymOsProvider>
            <AuthBootstrap />
            <NotificationBootstrap />
            <RootNavigation />
          </GymOsProvider>
        </AchievementProvider>
      </AppearanceProvider>
    </ThemeProvider>
  );
}
