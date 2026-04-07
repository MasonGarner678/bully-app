/**
 * Plaid client boundary — no network calls until backend + native SDK are wired.
 *
 * TODO: integrate Plaid — Link (link_token), item/public_token exchange,
 *       Transactions Sync / recurring streams, institution metadata, error handling.
 */

export type PlaidLinkEnvironment = 'sandbox' | 'development' | 'production';

/** Stub: returns when Link is implemented. */
export async function requestPlaidLinkToken(_userId: string): Promise<string> {
  // TODO: integrate Plaid — POST /link/token/create on your server with client_user_id.
  throw new Error('Plaid link token not available (stub)');
}

/** Stub: exchange public_token for access_token on server only — never in the client in production. */
export async function exchangePlaidPublicToken(_publicToken: string): Promise<void> {
  // TODO: integrate Plaid — server exchanges public_token; app stores item id reference only if needed.
  throw new Error('Plaid token exchange not available (stub)');
}
