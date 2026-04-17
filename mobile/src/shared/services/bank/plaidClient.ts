import { postEdgeFunction } from '@/services/api/edgeClient';
import type {
  PlaidLinkTokenResponse,
  PlaidPublicTokenExchangeResponse,
} from '@/shared/services/bank/types';

export type PlaidLinkEnvironment = 'sandbox' | 'development' | 'production';

type LinkTokenRequest = { userId: string; environment?: PlaidLinkEnvironment };
type PublicTokenExchangeRequest = { userId: string; publicToken: string };

/**
 * Requests a Plaid link_token from backend.
 * Backend owns Plaid keys and product configuration.
 */
export async function requestPlaidLinkToken(
  userId: string,
  environment: PlaidLinkEnvironment = 'development'
): Promise<string> {
  const res = await postEdgeFunction<LinkTokenRequest, PlaidLinkTokenResponse>('plaid/link/token/create', {
    userId,
    environment,
  });
  if (!res?.linkToken) {
    throw new Error('Plaid link token response missing token');
  }
  return res.linkToken;
}

/**
 * Exchange public_token on backend only.
 * Client sends short-lived public_token; backend stores access token.
 */
export async function exchangePlaidPublicToken(
  userId: string,
  publicToken: string
): Promise<PlaidPublicTokenExchangeResponse> {
  if (!publicToken) throw new Error('publicToken is required');
  return postEdgeFunction<PublicTokenExchangeRequest, PlaidPublicTokenExchangeResponse>(
    'plaid/item/public_token/exchange',
    { userId, publicToken }
  );
}
