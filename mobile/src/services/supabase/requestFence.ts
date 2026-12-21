/**
 * Data-request fence for account switches (Phase 3 security review H1).
 *
 * Storage modules check isRemoteReady() and then make one or more data requests. If the
 * session switches to another (existing) account in between, those later requests run with
 * the NEW user's JWT: a replace-style sync would delete that account's rows, and a
 * remote-first read would overwrite this phone's local data with the other account's.
 *
 * While the fence is closed, every PostgREST / Edge Function request fails immediately
 * (Auth requests still go through, the sign-in itself needs them). closeDataFence() also waits
 * for data requests already in flight (aborting them after FENCE_DRAIN_TIMEOUT_MS), so none
 * can land after the session switches. Storage
 * modules treat the failure like being offline: keep local data and mark the module dirty.
 */

const DATA_PATHS = ['/rest/v1/', '/functions/v1/'];

/**
 * How long closeDataFence() waits for in-flight requests before aborting them. React Native's
 * Android networking has no read timeout, so without a bound one hung request would block every
 * later sign-in. An aborted request was sent before the switch, with the old user's token, so
 * it can only have applied to the old account; aborting just drops its response.
 */
export const FENCE_DRAIN_TIMEOUT_MS = 10_000;

let closed = false;
const inFlight = new Map<Promise<unknown>, AbortController>();

export class DataFenceError extends Error {
  constructor() {
    super('remote_fenced');
    this.name = 'DataFenceError';
  }
}

function urlOf(input: Parameters<typeof fetch>[0]): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

function isDataRequest(input: Parameters<typeof fetch>[0]): boolean {
  const url = urlOf(input);
  return DATA_PATHS.some((path) => url.includes(path));
}

/** fetch for the Supabase client: rejects data requests while the fence is closed. */
export const fencedFetch: typeof fetch = (input, init) => {
  if (!isDataRequest(input)) return fetch(input, init);
  if (closed) return Promise.reject(new DataFenceError());
  const controller = new AbortController();
  const callerSignal = init?.signal;
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort();
    else callerSignal.addEventListener('abort', () => controller.abort(), { once: true });
  }
  const request = fetch(input, { ...init, signal: controller.signal });
  inFlight.set(request, controller);
  const forget = () => {
    inFlight.delete(request);
  };
  request.then(forget, forget);
  return request;
};

/** Blocks new data requests, then waits until none are in flight (aborting stragglers after the timeout). */
export async function closeDataFence(timeoutMs: number = FENCE_DRAIN_TIMEOUT_MS): Promise<void> {
  closed = true;
  const deadline = Date.now() + timeoutMs;
  while (inFlight.size > 0) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      // Abort and stop waiting (an abort may not settle a request stuck below fetch).
      for (const controller of inFlight.values()) controller.abort();
      inFlight.clear();
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      Promise.allSettled([...inFlight.keys()]),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, remaining);
      }),
    ]);
    clearTimeout(timer);
  }
}

export function openDataFence(): void {
  closed = false;
}

export function isDataFenceClosed(): boolean {
  return closed;
}
