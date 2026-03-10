import React, { useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View } from 'react-native';
import { useAuth } from '@/hooks/useAuth';
import { useModes } from '@/hooks/useModes';
import {
  DashboardScreen,
  StudentModeScreen,
  GymModeScreen,
  FinanceModeScreen,
} from '@/screens';
import { colors } from '@/theme/colors';
import type { ModeType } from '@/types/modeTypes';

const Tab = createBottomTabNavigator();

interface MainTabsProps {
  onOpenSubscription: () => void;
  onOpenProfile: () => void;
}

function MainTabs({ onOpenSubscription, onOpenProfile }: MainTabsProps) {
  const { user } = useAuth();
  const { modes } = useModes(user?.id ?? null);
  const activeModes = modes.map((m) => m.mode_type);
  const [currentMode, setCurrentMode] = useState<ModeType | null>(null);

  if (!user) return null;

  const openMode = (mode: ModeType) => setCurrentMode(mode);

  if (currentMode === 'student') {
    return (
      <StudentModeScreen
        userId={user.id}
        onBack={() => setCurrentMode(null)}
      />
    );
  }
  if (currentMode === 'gym') {
    return (
      <GymModeScreen
        userId={user.id}
        onBack={() => setCurrentMode(null)}
      />
    );
  }
  if (currentMode === 'finance') {
    return (
      <FinanceModeScreen
        userId={user.id}
        onBack={() => setCurrentMode(null)}
      />
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textSecondary,
        }}
      >
        <Tab.Screen name="Dashboard">
          {() => (
            <DashboardScreen
              user={user}
              activeModes={activeModes}
              onSelectMode={openMode}
              onOpenSubscription={onOpenSubscription}
              onOpenProfile={onOpenProfile}
            />
          )}
        </Tab.Screen>
      </Tab.Navigator>
    </View>
  );
}

export default MainTabs;
