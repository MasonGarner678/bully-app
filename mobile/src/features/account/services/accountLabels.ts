import type { AccountInfo } from '@/services/auth/session';
import type { AuthMethod } from '@/services/auth/accountUpgrade';

const PROVIDER_NAMES: Record<string, string> = {
  email: 'Email',
  apple: 'Apple',
  google: 'Google',
};

export function providerName(provider: string): string {
  return PROVIDER_NAMES[provider] ?? provider.charAt(0).toUpperCase() + provider.slice(1);
}

export function methodName(method: AuthMethod): string {
  return method === 'email' ? 'This email' : `This ${providerName(method)} account`;
}

/** Short label for the account entry in Profile. */
export function accountEntryLabel(account: AccountInfo | null): string {
  if (account?.needsSignIn) return 'Sign in to sync again';
  if (!account || account.isAnonymous) return 'Save your account';
  if (account.email) return account.email;
  if (account.providers.length > 0) {
    return `Signed in with ${account.providers.map(providerName).join(', ')}`;
  }
  return 'Your account';
}
