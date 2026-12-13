import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enCommon from './locales/en/common.json';
import enHabits from './locales/en/habits.json';
import enNotifications from './locales/en/notifications.json';
import enOnboarding from './locales/en/onboarding.json';
import enSettings from './locales/en/settings.json';
import enStats from './locales/en/stats.json';
import enTimer from './locales/en/timer.json';
import trCommon from './locales/tr/common.json';
import trHabits from './locales/tr/habits.json';
import trNotifications from './locales/tr/notifications.json';
import trOnboarding from './locales/tr/onboarding.json';
import trSettings from './locales/tr/settings.json';
import trStats from './locales/tr/stats.json';
import trTimer from './locales/tr/timer.json';

export type AppLanguage = 'tr' | 'en';

// Yeni namespace: tr ve en altına `<ad>.json` ekle, yukarıda import et ve buraya iki dile de kaydet.
export const resources = {
  tr: {
    common: trCommon,
    timer: trTimer,
    habits: trHabits,
    stats: trStats,
    settings: trSettings,
    notifications: trNotifications,
    onboarding: trOnboarding,
  },
  en: {
    common: enCommon,
    timer: enTimer,
    habits: enHabits,
    stats: enStats,
    settings: enSettings,
    notifications: enNotifications,
    onboarding: enOnboarding,
  },
};

// Anahtarlar tr kaynaklarından tiplenir; olmayan bir anahtar `tsc` hatası verir.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: (typeof resources)['tr'];
  }
}

/** Cihaz dili Türkçe ise 'tr', değilse 'en'. */
export function getDeviceLanguage(): AppLanguage {
  return getLocales()[0]?.languageCode === 'tr' ? 'tr' : 'en';
}

/** Ayarlardaki dil tercihini ('system' dahil) uygulama diline çözer. */
export function resolveLanguage(preference: AppLanguage | 'system'): AppLanguage {
  return preference === 'system' ? getDeviceLanguage() : preference;
}

// Kaynaklar pakete gömülü olduğundan init senkron tamamlanır; ilk render'da çeviriler hazırdır.
// eslint-disable-next-line import/no-named-as-default-member -- i18next'in belgelenen kullanımı varsayılan örnek üzerindendir.
void i18n.use(initReactI18next).init({
  resources,
  lng: getDeviceLanguage(),
  fallbackLng: 'en',
  defaultNS: 'common',
  // React Native'de HTML kaçışı gerekmez.
  interpolation: { escapeValue: false },
});

export default i18n;
