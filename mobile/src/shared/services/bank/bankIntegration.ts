import {
  exchangePlaidPublicToken,
  requestPlaidLinkToken,
  type PlaidLinkEnvironment,
} from '@/shared/services/bank/plaidClient';
import { fetchBankTransactionsForUser } from '@/shared/services/bank/transactions';
import { getBankIntegrationState, patchBankIntegrationState } from '@/shared/services/bank/bankStorage';
import type { BankIntegrationState } from '@/shared/services/bank/types';
import { trackEvent } from '@/shared/services/analytics';

export async function getBankState(): Promise<BankIntegrationState> {
  return getBankIntegrationState();
}

export async function connectBankFromPublicToken(
  userId: string,
  publicToken: string
): Promise<BankIntegrationState> {
  await patchBankIntegrationState((prev) => ({
    ...prev,
    connection: { ...prev.connection, status: 'connecting', lastError: null },
  }));
  try {
    const tokenRes = await exchangePlaidPublicToken(userId, publicToken);
    const linked = await patchBankIntegrationState((prev) => ({
      ...prev,
      connection: {
        ...prev.connection,
        status: 'connected',
        isLinked: true,
        institutionName: tokenRes.institutionName ?? prev.connection.institutionName,
        lastLinkedAt: new Date().toISOString(),
        lastError: null,
      },
    }));
    await trackEvent('bank_connect_success', { institution: tokenRes.institutionName ?? 'unknown' });
    return linked;
  } catch (error) {
    await trackEvent('bank_connect_error');
    return patchBankIntegrationState((prev) => ({
      ...prev,
      connection: {
        ...prev.connection,
        status: 'error',
        lastError: error instanceof Error ? error.message : 'Failed to connect bank',
      },
    }));
  }
}

export async function prepareBankLinkToken(
  userId: string,
  environment: PlaidLinkEnvironment = 'development'
): Promise<string> {
  return requestPlaidLinkToken(userId, environment);
}

export async function syncBankTransactions(userId: string): Promise<BankIntegrationState> {
  await patchBankIntegrationState((prev) => ({
    ...prev,
    sync: { ...prev.sync, status: 'syncing', lastError: null },
  }));
  try {
    await fetchBankTransactionsForUser(userId);
    await trackEvent('bank_sync_success');
    return getBankIntegrationState();
  } catch (error) {
    await trackEvent('bank_sync_error');
    return patchBankIntegrationState((prev) => ({
      ...prev,
      sync: {
        ...prev.sync,
        status: 'error',
        lastError: error instanceof Error ? error.message : 'Bank sync failed',
      },
    }));
  }
}

export async function disconnectBank(): Promise<BankIntegrationState> {
  await trackEvent('bank_disconnect');
  return patchBankIntegrationState((prev) => ({
    ...prev,
    connection: {
      ...prev.connection,
      status: 'disconnected',
      isLinked: false,
      institutionName: null,
      lastError: null,
    },
    sync: {
      ...prev.sync,
      status: 'idle',
      cursor: null,
      lastError: null,
    },
    transactions: [],
  }));
}
