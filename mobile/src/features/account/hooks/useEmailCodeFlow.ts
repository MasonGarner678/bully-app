import { useCallback, useState } from 'react';

import {
  confirmEmailUpgrade,
  requestEmailUpgrade,
  signInWithEmailOtp,
  verifySignInCode,
  type AuthResult,
  type SendCodeResult,
} from '@/services/auth/accountUpgrade';

import type { AccountFlowMode } from './useProviderAuth';

export type EmailStep = 'email' | 'code';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Supabase OTP length is configurable (6 by default). */
export const MIN_CODE_LENGTH = 6;
export const MAX_CODE_LENGTH = 10;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

/** Email entry -> code entry, for both upgrade and sign-in. */
export function useEmailCodeFlow(initialMode: AccountFlowMode, initialEmail = '') {
  const [mode, setMode] = useState<AccountFlowMode>(initialMode);
  const [step, setStep] = useState<EmailStep>('email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const applyFailure = useCallback((result: Exclude<AuthResult | SendCodeResult, { status: 'ok' | 'sent' }>) => {
    if (result.status === 'conflict') setConflict(true);
    else if (result.status === 'unavailable') setError(result.reason);
    else if (result.status === 'error') setError(result.message);
  }, []);

  const sendCode = useCallback(
    async (forMode: AccountFlowMode = mode) => {
      if (!isValidEmail(email)) {
        setError('Enter a valid email address.');
        return;
      }
      setBusy(true);
      setError(null);
      const result =
        forMode === 'upgrade' ? await requestEmailUpgrade(email) : await signInWithEmailOtp(email);
      setBusy(false);
      if (result.status === 'sent') {
        setCode('');
        setStep('code');
      } else {
        applyFailure(result);
      }
    },
    [applyFailure, email, mode]
  );

  const verify = useCallback(async () => {
    if (code.trim().length < MIN_CODE_LENGTH) {
      setError('Enter the code from the email.');
      return;
    }
    setBusy(true);
    setError(null);
    const result =
      mode === 'upgrade' ? await confirmEmailUpgrade(email, code) : await verifySignInCode(email, code);
    setBusy(false);
    if (result.status === 'ok') setDone(true);
    else applyFailure(result);
  }, [applyFailure, code, email, mode]);

  /** After a conflict: sign in to the account that owns this email instead. */
  const switchToSignIn = useCallback(async () => {
    setConflict(false);
    setMode('signin');
    await sendCode('signin');
  }, [sendCode]);

  const editEmail = useCallback(() => {
    setStep('email');
    setCode('');
    setError(null);
    setConflict(false);
  }, []);

  return {
    mode,
    step,
    email,
    setEmail,
    code,
    setCode: (value: string) => setCode(value.replace(/\D/g, '').slice(0, MAX_CODE_LENGTH)),
    busy,
    conflict,
    error,
    done,
    sendCode: () => sendCode(),
    verify,
    switchToSignIn,
    editEmail,
  };
}
