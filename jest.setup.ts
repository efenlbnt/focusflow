// Jest global kurulumu (setupFilesAfterEnv).
// Expo native modül mock'ları ihtiyaç doğdukça buraya eklenir.

import i18n from '@/lib/i18n';

// Sheet güvenli alan boşluklarını okur; testlerde SafeAreaProvider olmadığından kütüphanenin resmi mock'u kullanılır.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

// Zustand persist katmanı expo-sqlite/kv-store kullanır; native modül Jest'te yok, bellek içi sahte depo yeter.
jest.mock('expo-sqlite/kv-store', () => {
  const data = new Map<string, string>();
  const api = {
    getItem: async (key: string) => data.get(key) ?? null,
    setItem: async (key: string, value: string) => void data.set(key, value),
    removeItem: async (key: string) => void data.delete(key),
  };
  return { __esModule: true, default: api, Storage: api };
});

// Testler cihaz dilinden bağımsız, sabit Türkçe ile çalışır.
beforeAll(() => i18n.changeLanguage('tr'));
