import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useAuth } from '@/hooks/useAuth';
import { useModes } from '@/hooks/useModes';
import {
  LoginScreen,
  OnboardingScreen,
  SubscriptionScreen,
  ProfileScreen,
} from '@/screens';
import MainTabs from '@/navigation/MainTabs';
import { activateMode, updateUserProfile } from '@/services/api';
import { startSubscriptionFlow } from '@/services/stripeService';
import { colors } from '@/theme/colors';

export function AppNavigator() {
  const {
    user,
    loading,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    error,
    clearError,
    refreshProfile,
  } = useAuth();
  const { modes, fetchModes } = useModes(user?.id ?? null);
  const [showSubscription, setShowSubscription] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  if (loading && !session && !user) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!user) {
    return (
      <LoginScreen
        onSignIn={signInWithEmail}
        onSignUp={signUpWithEmail}
        error={error}
        loading={loading}
        onClearError={clearError}
      />
    );
  }

  if (modes.length === 0) {
    return (
      <OnboardingScreen
        onComplete={async (selectedModes) => {
          for (const mode of selectedModes) {
            await activateMode(mode);
          }
          await fetchModes();
        }}
      />
    );
  }

  if (showSubscription) {
    return (
      <SubscriptionScreen
        isPlus={user.bully_plus_active}
        onSubscribe={async (plan) => {
          await startSubscriptionFlow(user.id, plan);
          await refreshProfile();
          setShowSubscription(false);
        }}
        onBack={() => setShowSubscription(false)}
      />
    );
  }

  if (showProfile) {
    return (
      <ProfileScreen
        user={user}
        onUpdateProfile={async (updates) => {
          await updateUserProfile(user.id, updates);
          await refreshProfile();
        }}
        onSignOut={signOut}
        onBack={() => setShowProfile(false)}
      />
    );
  }

  return (
    <View style={styles.flex}>
      <MainTabs
        onOpenSubscription={() => setShowSubscription(true)}
        onOpenProfile={() => setShowProfile(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
});
