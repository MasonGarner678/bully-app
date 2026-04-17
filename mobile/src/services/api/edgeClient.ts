import { getSupabaseClient } from '@/services/supabase/client';

function getBaseUrl(): string {
  const base = process.env.EXPO_PUBLIC_API_URL as string | undefined;
  if (!base) {
    throw new Error('Missing EXPO_PUBLIC_API_URL. Set it before calling edge/API services.');
  }
  return base.replace(/\/$/, '');
}

export class EdgeClientError extends Error {
  status: number;
  body: string | null;

  constructor(message: string, status: number, body: string | null = null) {
    super(message);
    this.name = 'EdgeClientError';
    this.status = status;
    this.body = body;
  }
}

async function buildAuthHeaders(): Promise<Record<string, string>> {
  const supabase = getSupabaseClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  return session?.access_token
    ? { Authorization: `Bearer ${session.access_token}` }
    : {};
}

async function requestEdge<TRes>(path: string, init: RequestInit): Promise<TRes> {
  const url = `${getBaseUrl()}/${path.replace(/^\//, '')}`;
  const authHeaders = await buildAuthHeaders();
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...authHeaders,
      ...(init.headers ?? {}),
    },
  });

  const raw = await res.text();
  if (!res.ok) {
    throw new EdgeClientError(`Edge request failed: ${res.status}`, res.status, raw || null);
  }

  if (!raw) return null as TRes;
  return JSON.parse(raw) as TRes;
}

export async function postEdgeFunction<TBody extends object, TRes = unknown>(
  path: string,
  body: TBody,
  init?: RequestInit
): Promise<TRes> {
  return requestEdge<TRes>(path, {
    method: 'POST',
    body: JSON.stringify(body),
    ...init,
  });
}
