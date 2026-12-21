/**
 * Concurrent / duplicate account switches (Phase 3 remediation). Two overlapping sign-ins
 * (double tap, email code and Apple at once) used to run two begin/end pairs around one
 * session: the one that finished first called endAccountSwitch(), which reopened the data
 * fence and re-enabled plain seeds while the other was still switching (the H1 window again).
 * Runs against the LOCAL Supabase stack.
 */

import { phoneData, seedServerAccount, writePhone } from '@test/fixtures';
import {
  createPermanentUser,
  deleteTestUsers,
  launchApp,
  rowsOf,
  setFetchHook,
  shutdownApps,
  signInCodeFor,
  trackUser,
  wipeDevice,
} from '@test/localStack';

beforeEach(async () => {
  setFetchHook(null);
  await wipeDevice();
});

afterEach(async () => {
  setFetchHook(null);
  await shutdownApps();
});

afterAll(async () => {
  await deleteTestUsers();
});

test('a second sign-in while one is running is refused and does not end the first one’s switch', async () => {
  const b = await createPermanentUser();
  const server = await seedServerAccount(b.id);
  const app = await launchApp();
  const a = await app.session.ensureSession();
  trackUser(a);
  await writePhone(app, phoneData());
  expect(await app.seed.runInitialSeed()).toBe(true);
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- the instance this app's modules use
  const fence = require('@/services/supabase/requestFence') as typeof import('@/services/supabase/requestFence');

  // Hold the first sign-in's code check (slow network).
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  let seen!: () => void;
  const verifying = new Promise<void>((resolve) => (seen = resolve));
  let held = false;
  setFetchHook(async (url) => {
    if (!held && url.includes('/auth/v1/verify')) {
      held = true;
      seen();
      await gate;
    }
  });

  const code = await signInCodeFor(b.email);
  const first = app.account.verifySignInCode(b.email, code);
  await verifying;

  // Second attempt (double tap with a stale code) while the first is in flight.
  const second = await app.account.verifySignInCode(b.email, '000000');
  expect(second).toMatchObject({ status: 'error', message: expect.stringContaining('already in progress') });
  // The first switch is still protected: fence closed, plain seeds skipped.
  expect(fence.isDataFenceClosed()).toBe(true);
  expect(await app.seed.runInitialSeed()).toBe(false);

  release();
  expect(await first).toMatchObject({ status: 'ok', userId: b.id, userChanged: true, synced: true });
  expect(fence.isDataFenceClosed()).toBe(false);
  expect((await rowsOf('transactions', b.id)).map((r) => r.id)).toContain(server.expenseId);

  // A later sign-in attempt is not blocked forever.
  expect(await app.account.verifySignInCode(b.email, '000000')).not.toMatchObject({
    message: expect.stringContaining('already in progress'),
  });
});
