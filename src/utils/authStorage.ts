/**
 * Auth storage adapter that works on web (no SecureStore) and native.
 * Prevents crashes when SecureStore is unavailable (e.g. Expo web).
 */

import { Platform } from 'react-native';

type AuthStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

const inMemoryStore: Record<string, string> = {};

function createInMemoryStorage(): AuthStorage {
  return {
    getItem: async (key: string) => inMemoryStore[key] ?? null,
    setItem: async (key: string, value: string) => {
      inMemoryStore[key] = value;
    },
    removeItem: async (key: string) => {
      delete inMemoryStore[key];
    },
  };
}

/**
 * Returns a storage adapter safe for the current platform.
 * On web, uses in-memory store to avoid SecureStore crashes.
 */
export function getAuthStorage(): AuthStorage {
  if (Platform.OS === 'web') {
    return createInMemoryStorage();
  }
  try {
    const SecureStore = require('expo-secure-store');
    return {
      getItem: async (key: string) => SecureStore.getItemAsync(key),
      setItem: async (key: string, value: string) => SecureStore.setItemAsync(key, value),
      removeItem: async (key: string) => SecureStore.deleteItemAsync(key),
    };
  } catch {
    return createInMemoryStorage();
  }
}
