import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { AppButton } from '@/components/primitives';
import { FormMessage } from '@/features/account/components/FormMessage';
import { deleteAccountAndLocalData } from '@/features/account/services/deleteAccount';
import { useTheme } from '@/theme';

/** "Delete account": confirms, deletes server + local data, then restarts onboarding. */
export function DeleteAccountSection() {
  const theme = useTheme();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runDelete = async () => {
    setBusy(true);
    setError(null);
    const result = await deleteAccountAndLocalData();
    setBusy(false);
    if (result.status === 'error') {
      setError(result.message);
      return;
    }
    router.replace('/onboarding');
  };

  const confirm = () => {
    Alert.alert(
      'Delete your account?',
      'This permanently deletes your Bully account and everything synced to it, and clears this phone. It cannot be undone. An active Plus subscription must be cancelled separately in your App Store or Google Play settings.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete account', style: 'destructive', onPress: () => void runDelete() },
      ]
    );
  };

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
        Deleting your account removes all synced data permanently.
      </Text>
      <FormMessage kind="error" text={error} />
      <AppButton
        variant="ghost"
        fullWidth
        disabled={busy}
        onPress={confirm}
        accessibilityLabel="Delete account permanently"
      >
        {busy ? 'Deleting…' : 'Delete account'}
      </AppButton>
    </View>
  );
}
