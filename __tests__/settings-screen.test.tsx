import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';

import { DEFAULT_SETTINGS, SETTING_LIMITS, useSettingsStore } from '@/features/settings';
import { SettingsScreen } from '@/features/settings/components';
import { useTimerStore } from '@/features/timer';
import { renderWithTheme } from '@/test-utils';

jest.mock('@/db/client', () => ({ db: jest.requireActual('@/db/testing').createTestDb() }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
// Hatırlatıcı eylemi bildirim modülünü çeker; bu testte yalnızca ekran davranışı sınanır.
jest.mock('@/features/settings/reminder', () => ({ enableReminder: jest.fn() }));

let mockFileText = '';
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  File: class {
    uri: string;
    constructor(...parts: string[]) {
      this.uri = parts.join('/');
    }
    create() {}
    write() {
      return Promise.resolve();
    }
    text() {
      return Promise.resolve(mockFileText);
    }
  },
}));

const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

beforeEach(() => {
  jest.clearAllMocks();
  useSettingsStore.getState().applyValues(DEFAULT_SETTINGS);
});

describe('SettingsScreen', () => {
  it('stepper sınırda pasif olur ve değeri store a yazar', async () => {
    await renderWithTheme(<SettingsScreen />);
    const { min } = SETTING_LIMITS.focusMinutes;
    await act(async () => useSettingsStore.getState().setFocusMinutes(min));

    expect(screen.getByLabelText('Odak süresini azalt')).toBeDisabled();
    fireEvent.press(screen.getByLabelText('Odak süresini artır'));
    expect(useSettingsStore.getState().focusMinutes).toBe(min + 1);
    await waitFor(() => expect(screen.getByLabelText('Odak süresini azalt')).toBeEnabled());
  });

  it('tema chip i store u değiştirir', async () => {
    await renderWithTheme(<SettingsScreen />);
    fireEvent.press(screen.getByText('Koyu'));
    expect(useSettingsStore.getState().theme).toBe('dark');
  });

  it('dışa aktarma yedek dosyasını paylaşır', async () => {
    await renderWithTheme(<SettingsScreen />);
    await act(async () => fireEvent.press(screen.getByLabelText('Dışa aktar')));

    await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalledTimes(1));
    const [uri] = jest.mocked(Sharing.shareAsync).mock.calls[0];
    expect(uri).toMatch(/^file:\/\/\/cache\/focusflow-backup-\d{4}-\d{2}-\d{2}\.json$/);
  });

  it('bozuk yedek dosyasında hata mesajı gösterir ve veriyi değiştirmez', async () => {
    jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///picked.json', name: 'picked.json', lastModified: 0 }],
    });
    mockFileText = '{bozuk';
    await renderWithTheme(<SettingsScreen />);
    await act(async () => fireEvent.press(screen.getByLabelText('İçe aktar')));

    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith('İçe aktarılamadı', 'Dosya geçerli bir JSON değil.'),
    );
    expect(alertSpy).toHaveBeenCalledTimes(1);
  });

  it('içe aktarma çalışan zamanlayıcıyı sıfırlar ve yedekte olmayan seçili etiketi temizler', async () => {
    jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file:///picked.json', name: 'picked.json', lastModified: 0 }],
    });
    mockFileText = JSON.stringify({
      app: 'focusflow',
      schemaVersion: 1,
      exportedAt: 0,
      settings: DEFAULT_SETTINGS,
      tags: [],
      focusSessions: [],
      habits: [],
      habitLogs: [],
    });
    useTimerStore.getState().selectTag(42);
    useTimerStore.getState().start();
    await renderWithTheme(<SettingsScreen />);
    await act(async () => fireEvent.press(screen.getByLabelText('İçe aktar')));

    await waitFor(() => expect(alertSpy).toHaveBeenCalledTimes(1));
    const [, message, buttons] = alertSpy.mock.calls[0];
    expect(message).toContain('Çalışan zamanlayıcı sıfırlanacak.');
    await act(async () => buttons?.find((b) => b.style === 'destructive')?.onPress?.());

    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('Yedek geri yüklendi.'));
    expect(useTimerStore.getState().selectedTagId).toBeNull();
    expect(useTimerStore.getState().state.status).toBe('idle');
  });
});
