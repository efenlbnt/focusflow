import { useEffect } from 'react';

import i18n, { resolveLanguage, type AppLanguage } from './index';

/** Dil tercihini i18n'e yansıtır; değişim yeniden başlatma gerektirmez, 'system' cihaz diline çözülür. */
export function useSyncLanguage(language: AppLanguage | 'system'): void {
  useEffect(() => {
    void i18n.changeLanguage(resolveLanguage(language));
  }, [language]);
}
