import { fireEvent, screen } from '@testing-library/react-native';

import { focusSessions, listFocusSessionsInRange, type Database } from '@/db';
import { createTestDb } from '@/db/testing';
import { useHabitsStore } from '@/features/habits';
import { seedDemoData } from '@/features/stats/demoData';
import { useTagsStore } from '@/features/tags';
import { renderWithTheme } from '@/test-utils';

import StatsScreen from '../app/(tabs)/stats';

// `@/db/client` native expo-sqlite modülünü yükler; testte bellek içi veritabanı kullanılır.
const testDb: { current: Database } = {} as { current: Database };
jest.mock('@/db/client', () => ({
  get db() {
    return testDb.current;
  },
}));
// Hata durumu testi için `listFocusSessionsInRange` tek seferlik reddedilebilir; varsayılan gerçek uygulamadır.
jest.mock('@/db', () => {
  const actual = jest.requireActual<typeof import('@/db')>('@/db');
  return { ...actual, listFocusSessionsInRange: jest.fn(actual.listFocusSessionsInRange) };
});
// `useFocusEffect` testte sekme odağı olmadığından bağlandığında bir kez çalışır.
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return { useFocusEffect: (effect: () => void) => useEffect(effect, [effect]) };
});

beforeEach(() => {
  testDb.current = createTestDb();
  useHabitsStore.setState({ habits: [], archivedHabits: [], doneByHabit: {}, loaded: false });
  useTagsStore.setState({ tags: [], loaded: false });
});

describe('StatsScreen', () => {
  it('oturum yokken boş durumu gösterir', async () => {
    await renderWithTheme(<StatsScreen />);

    expect(await screen.findByText('Henüz odak oturumu yok')).toBeOnTheScreen();
    expect(
      screen.getByText('Henüz alışkanlık yok. Alışkanlıklar sekmesinden ilkini ekle.'),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('heatmap')).not.toBeOnTheScreen();
  });

  it('bugünkü oturumu özet kartlarına yansıtır', async () => {
    const startedAt = Date.now() - 1000;
    await testDb.current.insert(focusSessions).values({
      startedAt,
      endedAt: startedAt + 50 * 60_000,
      plannedDurationSec: 50 * 60,
      elapsedSec: 50 * 60,
      type: 'focus',
      completed: true,
    });
    await renderWithTheme(<StatsScreen />);

    expect(await screen.findByLabelText('Bugün odak: 50 dk')).toBeOnTheScreen();
    expect(screen.getByLabelText('Bu hafta odak: 50 dk')).toBeOnTheScreen();
    expect(screen.getByLabelText('Bugün tamamlanan: 1')).toBeOnTheScreen();
    expect(screen.queryByText('Henüz odak oturumu yok')).not.toBeOnTheScreen();
  });

  it('demo verisiyle ısı haritasını ve alışkanlıkları çizer', async () => {
    await seedDemoData(testDb.current, Date.now());
    await renderWithTheme(<StatsScreen />);

    const heatmap = await screen.findByTestId('heatmap');
    expect(heatmap.props.accessibilityLabel).toMatch(/^Son 12 ayda [1-9]\d* gün odaklandın/);
    expect(screen.getByText('Meditate')).toBeOnTheScreen();
    expect(screen.getByText('Workout')).toBeOnTheScreen();
  });

  it('yükleme hatasında i18n metnini ve yeniden dene düğmesini gösterir', async () => {
    jest.mocked(listFocusSessionsInRange).mockRejectedValueOnce(new Error('ham sqlite hatası'));
    await renderWithTheme(<StatsScreen />);

    expect(await screen.findByText('İstatistikler yüklenemedi')).toBeOnTheScreen();
    expect(
      screen.getByText('Veriler okunurken bir sorun oluştu. Biraz sonra tekrar dene.'),
    ).toBeOnTheScreen();
    expect(screen.queryByText('ham sqlite hatası')).not.toBeOnTheScreen();

    fireEvent.press(screen.getByText('Tekrar dene'));
    expect(await screen.findByText('Henüz odak oturumu yok')).toBeOnTheScreen();
  });
});
