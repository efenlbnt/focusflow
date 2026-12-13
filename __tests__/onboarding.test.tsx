import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { OnboardingScreen } from '@/features/onboarding';
import { DEFAULT_SETTINGS, useSettingsStore } from '@/features/settings';
import { ensureNotificationPermission } from '@/lib/notifications';
import { renderWithTheme } from '@/test-utils';

jest.mock('@/lib/notifications', () => ({ ensureNotificationPermission: jest.fn() }));

const ensurePermission = jest.mocked(ensureNotificationPermission);
const completed = () => useSettingsStore.getState().onboardingCompleted;

async function goToLastPage() {
  await fireEvent.press(screen.getByLabelText('İleri'));
  await fireEvent.press(screen.getByLabelText('İleri'));
  await screen.findByLabelText('Şimdi değil');
}

beforeEach(() => {
  jest.clearAllMocks();
  ensurePermission.mockResolvedValue(true);
  useSettingsStore.getState().applyValues(DEFAULT_SETTINGS);
});

describe('OnboardingScreen', () => {
  it('ilk sayfayı, göstergeyi ve Atla/İleri butonlarını gösterir', async () => {
    await renderWithTheme(<OnboardingScreen />);

    expect(screen.getByText('Odaklan')).toBeOnTheScreen();
    expect(screen.getByLabelText('Sayfa 1 / 3')).toBeOnTheScreen();
    expect(screen.getByLabelText('Atla')).toBeOnTheScreen();
    expect(screen.getByLabelText('İleri')).toBeOnTheScreen();
  });

  it('İleri ile sayfalar ilerler; son sayfada izin butonları çıkar', async () => {
    await renderWithTheme(<OnboardingScreen />);

    await fireEvent.press(screen.getByLabelText('İleri'));
    expect(screen.getByLabelText('Sayfa 2 / 3')).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText('İleri'));
    expect(screen.getByLabelText('Sayfa 3 / 3')).toBeOnTheScreen();
    expect(screen.getByLabelText('Bildirimlere izin ver')).toBeOnTheScreen();
    expect(screen.queryByLabelText('İleri')).toBeNull();
    expect(screen.queryByLabelText('Atla')).toBeNull();
  });

  it('Şimdi değil onboarding i tamamlar eder', async () => {
    await renderWithTheme(<OnboardingScreen />);
    await goToLastPage();

    await fireEvent.press(screen.getByLabelText('Şimdi değil'));

    expect(completed()).toBe(true);
    expect(ensurePermission).not.toHaveBeenCalled();
  });

  it('Bildirimlere izin ver izni ister ve tamamlar', async () => {
    await renderWithTheme(<OnboardingScreen />);
    await goToLastPage();

    await fireEvent.press(screen.getByLabelText('Bildirimlere izin ver'));

    await waitFor(() => expect(completed()).toBe(true));
    expect(ensurePermission).toHaveBeenCalledTimes(1);
    expect(completed()).toBe(true);
  });

  it('izin reddedilse de tamamlar', async () => {
    ensurePermission.mockResolvedValue(false);
    await renderWithTheme(<OnboardingScreen />);
    await goToLastPage();

    await fireEvent.press(screen.getByLabelText('Bildirimlere izin ver'));
    await waitFor(() => expect(completed()).toBe(true));

    expect(completed()).toBe(true);
  });

  it('Atla doğrudan tamamlar', async () => {
    await renderWithTheme(<OnboardingScreen />);

    await fireEvent.press(screen.getByLabelText('Atla'));

    expect(completed()).toBe(true);
    expect(ensurePermission).not.toHaveBeenCalled();
  });
});
