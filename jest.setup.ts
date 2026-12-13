// Jest global kurulumu (setupFilesAfterEnv).
// Expo native modül mock'ları ihtiyaç doğdukça buraya eklenir.

// Sheet güvenli alan boşluklarını okur; testlerde SafeAreaProvider olmadığından kütüphanenin resmi mock'u kullanılır.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
