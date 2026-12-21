import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AppCard } from '@/components/primitives';
import { providerName } from '@/features/account/services/accountLabels';
import type { AccountInfo } from '@/services/auth/session';
import { useTheme } from '@/theme';

export function AccountStatusCard({ account }: { account: AccountInfo | null }) {
  const theme = useTheme();
  if (!account) {
    return (
      <AppCard>
        <ActivityIndicator color={theme.colors.accent} />
      </AppCard>
    );
  }

  const saved = !account.isAnonymous;
  const title = account.needsSignIn ? 'Signed out on this phone' : saved ? 'Your account is saved' : 'Not saved yet';
  const body = account.needsSignIn
    ? account.hadSavedAccount
      ? 'Your data is still on this phone, but syncing is paused. Sign in to your account to sync again.'
      : 'Your data is still on this phone, but syncing is paused: this phone lost its connection to its backup.'
    : saved
      ? 'You can sign in on any device and keep your streaks, progress and Plus.'
      : 'Right now your progress lives only on this phone. Lose the phone or delete the app and it’s gone. Save it with Apple, Google or email.';

  return (
    <AppCard variant={saved ? 'elevated' : 'accent'} accessibilityLabel={`${title}. ${body}`}>
      <View style={[styles.row, { gap: theme.spacing.sm }]}>
        <MaterialIcons
          name={saved ? 'verified-user' : 'phonelink-lock'}
          size={22}
          color={saved ? theme.colors.success : theme.colors.accent}
        />
        <Text style={[theme.typography.h3, { color: theme.colors.text, flex: 1 }]}>{title}</Text>
      </View>
      <Text style={[theme.typography.body, { color: theme.colors.textSecondary, marginTop: theme.spacing.sm }]}>
        {body}
      </Text>
      {saved && account.email ? (
        <Text style={[theme.typography.bodyStrong, { color: theme.colors.text, marginTop: theme.spacing.sm }]}>
          {account.email}
        </Text>
      ) : null}
      {saved && account.providers.length > 0 ? (
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: theme.spacing.xs }]}>
          Sign-in methods: {account.providers.map(providerName).join(', ')}
        </Text>
      ) : null}
      {!saved && account.pendingEmail ? (
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted, marginTop: theme.spacing.xs }]}>
          Waiting for the code sent to {account.pendingEmail}
        </Text>
      ) : null}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
