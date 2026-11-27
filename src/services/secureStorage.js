import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Secure token storage adapter backed by expo-secure-store on native devices.
 * Falls back safely in non-native environments where SecureStore is unavailable.
 */
const memoryFallback = new Map();

export const secureStorageAdapter = {
  getItem: async (key) => {
    try {
      if (Platform.OS === 'web') {
        return memoryFallback.get(key) ?? null;
      }
      return await SecureStore.getItemAsync(key);
    } catch {
      return memoryFallback.get(key) ?? null;
    }
  },
  setItem: async (key, value) => {
    try {
      if (Platform.OS === 'web') {
        memoryFallback.set(key, value);
        return;
      }
      await SecureStore.setItemAsync(key, value);
    } catch {
      memoryFallback.set(key, value);
    }
  },
  removeItem: async (key) => {
    try {
      if (Platform.OS === 'web') {
        memoryFallback.delete(key);
        return;
      }
      await SecureStore.deleteItemAsync(key);
    } catch {
      memoryFallback.delete(key);
    }
  },
};
