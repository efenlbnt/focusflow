import { act, fireEvent, screen } from '@testing-library/react-native';

import type { Database } from '@/db';
import { createTestDb } from '@/db/testing';
import { useHabitsStore } from '@/features/habits';
import { renderWithTheme } from '@/test-utils';

import HabitsScreen from '../app/(tabs)/habits';

// `@/db/client` native expo-sqlite modülünü yükler; testte bellek içi veritabanı kullanılır.
// Her testte `testDb.current` yeni bir veritabanıyla değiştirilir (testler birbirinden bağımsız kalır).
const testDb: { current: Database } = {} as { current: Database };
jest.mock('@/db/client', () => ({
  get db() {
    return testDb.current;
  },
}));
// Otomatik mock `undefined` döndürür; bileşenler `.catch` zincirlediği için Promise döndürülür.
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
}));

beforeEach(() => {
  testDb.current = createTestDb();
  useHabitsStore.setState({ habits: [], archivedHabits: [], doneByHabit: {}, loaded: false });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('HabitsScreen', () => {
  it('boş durumu gösterir, alışkanlık ekletir ve bugünü işaretletir', async () => {
    await act(() => useHabitsStore.getState().load(testDb.current));
    await renderWithTheme(<HabitsScreen />);

    expect(screen.getByText('Henüz alışkanlık yok')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'İlk alışkanlığını ekle' }));
    await fireEvent.changeText(screen.getByLabelText('Ad'), 'Kitap oku');
    await fireEvent.press(screen.getByRole('button', { name: 'Kaydet' }));

    const checkbox = await screen.findByRole('checkbox', { name: 'Kitap oku bugün yapıldı' });
    expect(checkbox).not.toBeChecked();
    expect(screen.queryByText('Henüz alışkanlık yok')).not.toBeOnTheScreen();

    await fireEvent.press(checkbox);

    expect(
      await screen.findByRole('checkbox', { name: 'Kitap oku bugün yapıldı', checked: true }),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /Kitap oku, 1 günlük seri/ })).toBeOnTheScreen();
  });

  it('hedef günler boşken hata gösterir', async () => {
    await renderWithTheme(<HabitsScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Alışkanlık ekle' }));
    await fireEvent.changeText(screen.getByLabelText('Ad'), 'Su iç');
    // "Her gün" seçili başlar; tüm günleri tek tek kapat.
    for (const day of ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']) {
      await fireEvent.press(screen.getByRole('button', { name: day }));
    }
    await fireEvent.press(screen.getByRole('button', { name: 'Kaydet' }));

    expect(await screen.findByText('En az bir hedef gün seç.')).toBeOnTheScreen();
  });

  it('hedef dışı günde onay kutusu devre dışıdır', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    jest.setSystemTime(new Date(2026, 4, 9, 12, 0, 0)); // Cumartesi
    await act(() => useHabitsStore.getState().load(testDb.current));
    await renderWithTheme(<HabitsScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Alışkanlık ekle' }));
    await fireEvent.changeText(screen.getByLabelText('Ad'), 'Spor');
    await fireEvent.press(screen.getByRole('button', { name: 'Hafta içi' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Kaydet' }));

    const checkbox = await screen.findByRole('checkbox', { name: 'Spor bugün yapıldı' });
    expect(checkbox).toBeDisabled();
  });
});
