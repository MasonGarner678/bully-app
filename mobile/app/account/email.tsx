/**
 * Email code flow. `?mode=upgrade` (default) attaches the email to the current account;
 * `?mode=signin` signs in to an existing account. Optional `?email=` pre-fills the field.
 */
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccountHeader } from '@/features/account/components/AccountHeader';
import { ConflictNotice } from '@/features/account/components/ConflictNotice';
import { EmailCodeForm } from '@/features/account/components/EmailCodeForm';
import { useEmailCodeFlow } from '@/features/account/hooks/useEmailCodeFlow';
import { useTheme } from '@/theme';

export default function AccountEmailScreen() {
  const router = useRouter();
  const theme = useTheme();
  const params = useLocalSearchParams<{ mode?: string; email?: string }>();
  const flow = useEmailCodeFlow(params.mode === 'signin' ? 'signin' : 'upgrade', params.email ?? '');

  useEffect(() => {
    if (flow.done) router.back();
  }, [flow.done, router]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]} edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <AccountHeader title={flow.mode === 'signin' ? 'Sign in with email' : 'Save with email'} />
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={{ padding: theme.spacing.screenX, gap: theme.spacing.lg }}
          keyboardShouldPersistTaps="handled"
        >
          {flow.conflict ? (
            <ConflictNotice
              method="email"
              busy={flow.busy}
              onSignIn={() => void flow.switchToSignIn()}
              onDismiss={flow.editEmail}
            />
          ) : (
            <EmailCodeForm flow={flow} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
});
