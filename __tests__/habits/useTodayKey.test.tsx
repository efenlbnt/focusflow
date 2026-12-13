import { act, renderHook } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { useTodayKey } from '@/features/habits/useTodayKey';

describe('useTodayKey', () => {
  let changeListener: ((state: AppStateStatus) => void) | undefined;
  const remove = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    remove.mockClear();
    changeListener = undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      changeListener = listener;
      return { remove };
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('gece yarısından sonra yeni güne geçer', async () => {
    jest.setSystemTime(new Date(2026, 4, 9, 23, 59, 59));
    const { result } = await renderHook(() => useTodayKey());
    expect(result.current).toBe('2026-05-09');

    await act(async () => {
      jest.advanceTimersByTime(2000);
    });

    expect(result.current).toBe('2026-05-10');
  });

  it('uygulama ön plana dönünce günü yeniden okur', async () => {
    jest.setSystemTime(new Date(2026, 4, 9, 12, 0, 0));
    const { result } = await renderHook(() => useTodayKey());

    // Zamanlayıcı çalışmadan saat ilerler (arka plandaki duraklama).
    jest.setSystemTime(new Date(2026, 4, 11, 8, 0, 0));
    await act(async () => changeListener?.('background'));
    expect(result.current).toBe('2026-05-09');

    await act(async () => changeListener?.('active'));
    expect(result.current).toBe('2026-05-11');
  });

  it('unmount olunca zamanlayıcıyı ve dinleyiciyi temizler', async () => {
    jest.setSystemTime(new Date(2026, 4, 9, 12, 0, 0));
    const clearSpy = jest.spyOn(global, 'clearTimeout');
    const { unmount } = await renderHook(() => useTodayKey());
    clearSpy.mockClear();

    await unmount();

    expect(clearSpy).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
