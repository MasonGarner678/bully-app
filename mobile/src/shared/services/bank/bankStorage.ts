import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '@/shared/services/storage';
import type { BankIntegrationState, BankTransaction } from '@/shared/services/bank/types';
import { logger } from '@/shared/services/logger';

function defaultBankState(): BankIntegrationState {
  return {
    connection: {
      status: 'disconnected',
      isLinked: false,
      institutionName: null,
      lastLinkedAt: null,
      lastError: null,
    },
    sync: {
      status: 'idle',
      cursor: null,
      lastSyncedAt: null,
      lastError: null,
    },
    transactions: [],
    categoryOverrides: {},
  };
}

function isBankTransaction(value: unknown): value is BankTransaction {
  if (!value || typeof value !== 'object') return false;
  const tx = value as BankTransaction;
  return (
    typeof tx.id === 'string' &&
    typeof tx.amount === 'number' &&
    typeof tx.category === 'string' &&
    typeof tx.date === 'string' &&
    (typeof tx.merchant === 'string' || tx.merchant === null)
  );
}

function parseState(raw: string): BankIntegrationState {
  try {
    const parsed = JSON.parse(raw) as Partial<BankIntegrationState>;
    const base = defaultBankState();
    if (parsed.connection && typeof parsed.connection === 'object') {
      base.connection = { ...base.connection, ...parsed.connection };
    }
    if (parsed.sync && typeof parsed.sync === 'object') {
      base.sync = { ...base.sync, ...parsed.sync };
    }
    if (Array.isArray(parsed.transactions)) {
      base.transactions = parsed.transactions.filter(isBankTransaction);
    }
    if (parsed.categoryOverrides && typeof parsed.categoryOverrides === 'object') {
      base.categoryOverrides = { ...parsed.categoryOverrides };
    }
    return base;
  } catch (error) {
    logger.debug('bankStorage.parseState', error);
    return defaultBankState();
  }
}

export async function getBankIntegrationState(): Promise<BankIntegrationState> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.bankIntegrationStateV1);
  if (!raw) return defaultBankState();
  return parseState(raw);
}

export async function setBankIntegrationState(next: BankIntegrationState): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.bankIntegrationStateV1, JSON.stringify(next));
}

export async function patchBankIntegrationState(
  patcher: (prev: BankIntegrationState) => BankIntegrationState
): Promise<BankIntegrationState> {
  const prev = await getBankIntegrationState();
  const next = patcher(prev);
  await setBankIntegrationState(next);
  return next;
}
