/**
 * Bottom tabs (Home, Profile) plus the first-run gate.
 *
 * The onboarding check lives here rather than in app/index.tsx because
 * app/index.tsx and app/(tabs)/index.tsx would both claim the "/" route.
 */

import { Redirect, Tabs } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { HapticTab } from '@/shared/ui/haptic-tab';
import { IconSymbol } from '@/shared/ui/primitives/icon-symbol';
import { getOnboardingDone } from '@/shared/services/storage';
import { logger } from '@/shared/services/logger';

type GateState = 'checking' | 'onboarding' | 'ready';

export default function TabLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [gate, setGate] = useState<GateState>('checking');

  useEffect(() => {
    let cancelled = false;
    getOnboardingDone()
      .then((done) => {
        if (!cancelled) setGate(done ? 'ready' : 'onboarding');
      })
      .catch((error) => {
        // Storage unreadable: don't trap the user outside the app.
        logger.warn('tabs.onboardingCheck', error);
        if (!cancelled) setGate('ready');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (gate === 'checking') {
    return <View style={[styles.fill, { backgroundColor: colors.background }]} />;
  }
  if (gate === 'onboarding') {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: {
          height: 52 + insets.bottom,
          paddingTop: 4,
          paddingBottom: Math.max(insets.bottom, 6),
          backgroundColor: colors.tabBar,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.tabBarBorder,
          elevation: Platform.OS === 'android' ? 3 : 0,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        tabBarItemStyle: { paddingVertical: 4 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarAccessibilityLabel: 'Home',
          tabBarIcon: ({ color }) => <IconSymbol size={22} name="house.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarAccessibilityLabel: 'Profile',
          tabBarIcon: ({ color }) => <IconSymbol size={22} name="person.fill" color={color} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
