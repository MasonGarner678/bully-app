import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { AppButton } from '@/components/primitives';
import { useTheme } from '@/theme';

import { MAX_CODE_LENGTH, MIN_CODE_LENGTH, isValidEmail, type useEmailCodeFlow } from '../hooks/useEmailCodeFlow';
import { FormMessage } from './FormMessage';

type Flow = ReturnType<typeof useEmailCodeFlow>;

/** Email entry, then code entry. All state lives in useEmailCodeFlow. */
export function EmailCodeForm({ flow }: { flow: Flow }) {
  const theme = useTheme();
  const inputStyle = [
    styles.input,
    theme.typography.body,
    {
      color: theme.colors.text,
      backgroundColor: theme.colors.surfaceElevated,
      borderColor: theme.colors.border,
      borderRadius: theme.radii.lg,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm + 4,
    },
  ];

  if (flow.step === 'email') {
    return (
      <View style={{ gap: theme.spacing.md }}>
        <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
          {flow.mode === 'upgrade'
            ? 'We’ll email you a code. Your progress stays exactly as it is.'
            : 'We’ll email a code to the address on your Bully account.'}
        </Text>
        <TextInput
          value={flow.email}
          onChangeText={flow.setEmail}
          placeholder="you@example.com"
          placeholderTextColor={theme.colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={flow.sendCode}
          editable={!flow.busy}
          accessibilityLabel="Email address"
          style={inputStyle}
        />
        <FormMessage kind="error" text={flow.error} />
        <AppButton
          size="lg"
          fullWidth
          loading={flow.busy}
          disabled={!isValidEmail(flow.email)}
          onPress={flow.sendCode}
          accessibilityLabel="Send code"
        >
          Send code
        </AppButton>
      </View>
    );
  }

  return (
    <View style={{ gap: theme.spacing.md }}>
      <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
        Enter the code we sent to{' '}
        <Text style={{ color: theme.colors.text, fontFamily: theme.fonts.sansSemiBold }}>{flow.email}</Text>.
      </Text>
      <TextInput
        value={flow.code}
        onChangeText={flow.setCode}
        placeholder="123456"
        placeholderTextColor={theme.colors.textMuted}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={MAX_CODE_LENGTH}
        returnKeyType="done"
        onSubmitEditing={flow.verify}
        editable={!flow.busy}
        autoFocus
        accessibilityLabel="Verification code"
        style={[inputStyle, styles.code]}
      />
      <FormMessage kind="error" text={flow.error} />
      <AppButton
        size="lg"
        fullWidth
        loading={flow.busy}
        disabled={flow.code.length < MIN_CODE_LENGTH}
        onPress={flow.verify}
        accessibilityLabel={flow.mode === 'upgrade' ? 'Confirm and save account' : 'Confirm and sign in'}
      >
        {flow.mode === 'upgrade' ? 'Save account' : 'Sign in'}
      </AppButton>
      <View style={[styles.row, { gap: theme.spacing.sm }]}>
        <AppButton variant="ghost" size="sm" onPress={flow.sendCode} disabled={flow.busy} accessibilityLabel="Send a new code">
          Send a new code
        </AppButton>
        <AppButton variant="ghost" size="sm" onPress={flow.editEmail} disabled={flow.busy} accessibilityLabel="Change email address">
          Change email
        </AppButton>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: StyleSheet.hairlineWidth },
  code: { letterSpacing: 6, textAlign: 'center' },
  row: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' },
});
