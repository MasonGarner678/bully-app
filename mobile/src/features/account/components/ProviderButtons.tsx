import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as AppleAuthentication from 'expo-apple-authentication';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/primitives';
import { isAppleSignInAvailable, isGoogleSignInAvailable } from '@/services/auth/accountUpgrade';
import { logger } from '@/shared/services/logger';
import { useTheme } from '@/theme';

import type { AccountFlowMode } from '../hooks/useProviderAuth';

type Props = {
  mode: AccountFlowMode;
  busy: 'apple' | 'google' | null;
  onApple: () => void;
  onGoogle: () => void;
  onEmail: () => void;
};

export function ProviderButtons({ mode, busy, onApple, onGoogle, onEmail }: Props) {
  const theme = useTheme();
  const [appleAvailable, setAppleAvailable] = useState(false);
  const googleAvailable = isGoogleSignInAvailable();
  const verb = mode === 'upgrade' ? 'Continue' : 'Sign in';

  useEffect(() => {
    let active = true;
    isAppleSignInAvailable()
      .then((ok) => {
        if (active) setAppleAvailable(ok);
      })
      .catch((error: unknown) => logger.warn('ProviderButtons.apple', error));
    return () => {
      active = false;
    };
  }, []);

  return (
    <View style={{ gap: theme.spacing.sm }}>
      {appleAvailable ? (
        busy === 'apple' ? (
          <View style={[styles.appleBusy, { borderRadius: theme.radii.lg, borderColor: theme.colors.border }]}>
            <ActivityIndicator color={theme.colors.text} />
          </View>
        ) : (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={
              mode === 'upgrade'
                ? AppleAuthentication.AppleAuthenticationButtonType.CONTINUE
                : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN
            }
            buttonStyle={
              theme.scheme === 'dark'
                ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
            }
            cornerRadius={theme.radii.lg}
            style={styles.apple}
            onPress={busy ? () => undefined : onApple}
          />
        )
      ) : null}
      {googleAvailable ? (
        <AppButton
          variant="secondary"
          size="lg"
          fullWidth
          loading={busy === 'google'}
          disabled={busy !== null}
          onPress={onGoogle}
          accessibilityLabel={`${verb} with Google`}
          iconLeft={<MaterialIcons name="account-circle" size={20} color={theme.colors.text} />}
        >
          {`${verb} with Google`}
        </AppButton>
      ) : null}
      <AppButton
        variant="secondary"
        size="lg"
        fullWidth
        disabled={busy !== null}
        onPress={onEmail}
        accessibilityLabel={`${verb} with email`}
        iconLeft={<MaterialIcons name="mail-outline" size={20} color={theme.colors.text} />}
      >
        {`${verb} with email`}
      </AppButton>
    </View>
  );
}

const styles = StyleSheet.create({
  // Apple's button needs an explicit height; 54 matches AppButton size "lg".
  apple: { width: '100%', height: 54 },
  appleBusy: {
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
