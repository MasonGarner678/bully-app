/**
 * Ensures an (anonymous) Supabase session on launch and when the app returns to the
 * foreground, then seeds the server with this device's local data once per user.
 * Renders nothing; the app never waits on it (local data works offline).
 */

import { useEffect } from 'react';
import { AppState } from 'react-native';
import { ensureSession } from '@/services/auth/session';
import { runInitialSeed } from '@/services/sync/initialSeed';
import { configurePurchases } from '@/features/plus/services/revenueCat';
import { logger } from '@/shared/services/logger';

async function bootstrap(): Promise<void> {
  const userId = await ensureSession();
  if (!userId) return;
  // RevenueCat's appUserID must be the Supabase user id so the webhook can map purchases.
  await configurePurchases(userId);
  await runInitialSeed();
}

export function AuthBootstrap() {
  useEffect(() => {
    bootstrap().catch((error) => logger.warn('authBootstrap.launch', error));
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        bootstrap().catch((error) => logger.warn('authBootstrap.foreground', error));
      }
    });
    return () => sub.remove();
  }, []);

  return null;
}
