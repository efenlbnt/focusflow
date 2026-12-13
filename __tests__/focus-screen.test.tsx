import { screen } from '@testing-library/react-native';

import { renderWithTheme } from '@/test-utils';

import FocusScreen from '../app/(tabs)/index';

// `@/db/client` native expo-sqlite modülünü yükler; testte bellek içi veritabanı kullanılır.
jest.mock('@/db/client', () => ({
  db: jest.requireActual('@/db/testing').createTestDb(),
}));
jest.mock('expo-haptics');

describe('FocusScreen', () => {
  it('kalan süreyi, fazı ve başlat düğmesini gösterir', async () => {
    await renderWithTheme(<FocusScreen />);

    expect(screen.getByText('25:00')).toBeOnTheScreen();
    expect(screen.getByText('Odak')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Başlat' })).toBeOnTheScreen();
    expect(await screen.findByText('Etiketsiz')).toBeOnTheScreen();
  });
});
