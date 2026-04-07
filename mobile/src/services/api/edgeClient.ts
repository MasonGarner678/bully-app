/**
 * Call Supabase Edge Functions or your API — no Stripe secret keys on device.
 * TODO: Implement fetch to Edge for: AI features, subscription verification, receipt validation.
 */

const getBaseUrl = (): string =>
  (process.env.EXPO_PUBLIC_API_URL as string | undefined) ?? '';

export async function postEdgeFunction<TBody extends object, TRes = unknown>(
  path: string,
  body: TBody,
  init?: RequestInit
): Promise<TRes> {
  const base = getBaseUrl();
  if (!base) {
    throw new Error('EXPO_PUBLIC_API_URL is not configured');
  }
  const res = await fetch(`${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    body: JSON.stringify(body),
    ...init,
  });
  if (!res.ok) {
    throw new Error(`Edge request failed: ${res.status}`);
  }
  return (await res.json()) as TRes;
}
