import React from 'react';
import { Text } from 'react-native';

import { AppButton, AppCard } from '@/components/primitives';
import { methodName } from '@/features/account/services/accountLabels';
import type { AuthMethod } from '@/services/auth/accountUpgrade';
import { useTheme } from '@/theme';

type Props = {
  method: AuthMethod;
  busy?: boolean;
  onSignIn: () => void;
  onDismiss: () => void;
};

/** Shown when the chosen email / Apple / Google already belongs to another Bully account. */
export function ConflictNotice({ method, busy, onSignIn, onDismiss }: Props) {
  const theme = useTheme();
  return (
    <AppCard variant="elevated" title="That account already exists">
      <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
        {methodName(method)} is already linked to another Bully account, so it can&apos;t be added to
        this one.
      </Text>
      <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: theme.spacing.sm }]}>
        You can sign in to that account instead. Items that are only on this phone will be added
        to that account.
      </Text>
      <AppButton
        onPress={onSignIn}
        loading={busy}
        fullWidth
        accessibilityLabel="Sign in to the existing account"
        style={{ marginTop: theme.spacing.md }}
      >
        Sign in to that account
      </AppButton>
      <AppButton
        variant="ghost"
        onPress={onDismiss}
        fullWidth
        accessibilityLabel="Use a different sign-in method"
        style={{ marginTop: theme.spacing.sm }}
      >
        Use something else
      </AppButton>
    </AppCard>
  );
}
