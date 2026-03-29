import { DarkTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';

// Keep native splash visible until the gate has decided where to navigate (avoids flicker).
SplashScreen.preventAutoHideAsync().catch(() => {});

const BullyDarkTheme = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    primary: '#e11d48',
    background: '#0a0a0b',
    card: '#141416',
    text: '#fafafa',
    border: '#27272a',
  },
};

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={BullyDarkTheme}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#0a0a0b' },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ presentation: 'card' }} />
          <Stack.Screen name="modes" options={{ presentation: 'card' }} />
          <Stack.Screen name="finance" options={{ headerShown: false }} />
          <Stack.Screen name="daily-check-in" options={{ presentation: 'modal', animation: 'fade' }} />
        </Stack>
        <StatusBar style="light" />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
