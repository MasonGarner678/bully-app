/**
 * "Save your account": upgrade the anonymous user (Apple / Google / email), or, with
 * `?mode=signin`, sign in to an existing account on this device.
 */
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/primitives';
import { AccountHeader } from '@/features/account/components/AccountHeader';
import { AccountStatusCard } from '@/features/account/components/AccountStatusCard';
import { ConflictNotice } from '@/features/account/components/ConflictNotice';
import { DeleteAccountSection } from '@/features/account/components/DeleteAccountSection';
import { FormMessage } from '@/features/account/components/FormMessage';
import { ProviderButtons } from '@/features/account/components/ProviderButtons';
import { RestartSyncSection } from '@/features/account/components/RestartSyncSection';
import { useAccountInfo } from '@/features/account/hooks/useAccountInfo';
import { useProviderAuth, type AccountFlowMode } from '@/features/account/hooks/useProviderAuth';
import { useTheme } from '@/theme';

export default function AccountScreen() {
  const router = useRouter();
  const theme = useTheme();
  const params = useLocalSearchParams<{ mode?: string }>();
  const { account, refresh } = useAccountInfo();
  // Lost session on a synced phone: only signing in (or starting again) makes sense.
  const mode: AccountFlowMode = params.mode === 'signin' || account?.needsSignIn ? 'signin' : 'upgrade';
  const provider = useProviderAuth();

  const isSaved = account !== null && !account.isAnonymous;
  const showMethods = mode === 'signin' || !isSaved;

  const openEmail = (emailMode: AccountFlowMode) =>
    router.push({ pathname: '/account/email', params: { mode: emailMode } });

  const onConflictSignIn = () => {
    const method = provider.conflict;
    provider.clearConflict();
    if (method === 'apple' || method === 'google') void provider.run(method, 'signin');
    else openEmail('signin');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <AccountHeader title={mode === 'signin' ? 'Sign in' : 'Save your account'} />
      <ScrollView
        contentContainerStyle={{ padding: theme.spacing.screenX, gap: theme.spacing.lg }}
        keyboardShouldPersistTaps="handled"
      >
        <AccountStatusCard account={account} />
        {mode === 'signin' ? (
          <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
            Sign in to the Bully account you already have. Items that are only on this phone will
            be added to that account.
          </Text>
        ) : null}

        {provider.conflict ? (
          <ConflictNotice
            method={provider.conflict}
            busy={provider.busy !== null}
            onSignIn={onConflictSignIn}
            onDismiss={provider.clearConflict}
          />
        ) : null}

        <FormMessage kind="success" text={provider.notice} />
        <FormMessage kind="error" text={provider.error} />

        {showMethods && !provider.conflict ? (
          <ProviderButtons
            mode={mode}
            busy={provider.busy}
            onApple={() => void provider.run('apple', mode)}
            onGoogle={() => void provider.run('google', mode)}
            onEmail={() => openEmail(mode)}
          />
        ) : null}

        {mode === 'upgrade' && !isSaved ? (
          <AppButton
            variant="ghost"
            fullWidth
            onPress={() => router.push({ pathname: '/account', params: { mode: 'signin' } })}
            accessibilityLabel="Sign in to an existing account"
          >
            Already have an account? Sign in
          </AppButton>
        ) : null}

        {account?.needsSignIn ? (
          <RestartSyncSection hadSavedAccount={account.hadSavedAccount} onDone={() => void refresh()} />
        ) : null}

        {mode === 'upgrade' && account?.userId ? <DeleteAccountSection /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
});
