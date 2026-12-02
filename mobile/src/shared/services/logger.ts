/**
 * Minimal app logger. Use instead of empty catch blocks.
 *
 * - Dev builds: everything goes to the console.
 * - Release builds: debug/info are dropped; warn/error are kept in an in-memory
 *   ring buffer (getRecentLogs) so a crash reporter can be plugged in later.
 * - Repeated identical warnings (same scope + message) are logged once per session,
 *   so expected failures (e.g. "not signed in" on every sync) don't flood the console.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export type LogEntry = {
  level: LogLevel;
  scope: string;
  message: string;
  at: string;
};

const MAX_ENTRIES = 100;
const recent: LogEntry[] = [];
const seenWarnings = new Set<string>();

function describe(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

function write(level: LogLevel, scope: string, error?: unknown): void {
  const message = error === undefined ? '' : describe(error);

  if (level === 'warn') {
    const key = `${scope}|${message}`;
    if (seenWarnings.has(key)) return;
    seenWarnings.add(key);
  }

  if (level === 'warn' || level === 'error') {
    recent.push({ level, scope, message, at: new Date().toISOString() });
    if (recent.length > MAX_ENTRIES) recent.shift();
  }

  if (!__DEV__) return; // release: buffer warn/error only, until a crash reporter is wired up

  const line = message ? `[${scope}] ${message}` : `[${scope}]`;
  if (level === 'error') console.error(line, error instanceof Error ? error : '');
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export const logger = {
  /** Expected, harmless fallbacks (e.g. corrupt cache entry ignored). */
  debug: (scope: string, error?: unknown) => write('debug', scope, error),
  info: (scope: string, detail?: unknown) => write('info', scope, detail),
  /** Something failed and we fell back (e.g. remote sync failed, using local data). */
  warn: (scope: string, error?: unknown) => write('warn', scope, error),
  /** A user-visible operation failed. */
  error: (scope: string, error?: unknown) => write('error', scope, error),
};

export function getRecentLogs(): readonly LogEntry[] {
  return recent;
}
