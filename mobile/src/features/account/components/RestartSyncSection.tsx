import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { AppButton } from '@/components/primitives';
import { FormMessage } from '@/features/account/components/FormMessage';
import { startNewSyncedAccount } from '@/services/auth/accountUpgrade';
import { useTheme } from '@/theme';

/**
 * Shown when the session was lost on a synced phone. Starting again is an explicit choice:
 * it backs this phone's data up to a NEW account; the old one is left as it is.
 */
export function RestartSyncSection({ hadSavedAccount, onDone }: { hadSavedAccount: boolean; onDone: () => void }) {
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    const result = await startNewSyncedAccount();
    setBusy(false);
    if (result.status === 'ok') {
      setNotice(result.synced ? 'Syncing again. Your data is backed up.' : 'Syncing will finish when you’re back online.');
      onDone();
    } else if (result.status === 'unavailable') {
      setError(result.reason);
    } else if (result.status === 'error') {
      setError(result.message);
    }
  };

  const confirm = () => {
    Alert.alert(
      'Start syncing as a new account?',
      hadSavedAccount
        ? 'Your data on this phone will be backed up to a new account. Your saved account is not changed, and you can’t merge the two later. Plus stays with your saved account.'
        : 'Your data on this phone will be backed up to a new account. The old backup can’t be recovered, and Plus from it doesn’t carry over.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start syncing', onPress: () => void run() },
      ]
    );
  };

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
        {hadSavedAccount
          ? 'Can’t sign in? You can back this phone up to a new account instead.'
          : 'Your progress was saved without an email or Apple/Google sign-in, so it can’t be signed back into. Back this phone up to a new account to keep syncing.'}
      </Text>
      <FormMessage kind="error" text={error} />
      <FormMessage kind="success" text={notice} />
      <AppButton
        variant={hadSavedAccount ? 'ghost' : 'primary'}
        fullWidth
        disabled={busy}
        onPress={confirm}
        accessibilityLabel="Start syncing this phone as a new account"
      >
        {busy ? 'Starting…' : 'Start syncing as a new account'}
      </AppButton>
    </View>
  );
}
