# FocusFlow — İlerleme

Durumlar: ⏳ Bekliyor · 🚧 Devam ediyor · ✅ Tamamlandı · ⏸️ Ertelendi

| # | Adım | Durum | Tarih | Not |
|---|---|---|---|---|
| 01 | Proje iskeleti ve CI | ✅ Tamamlandı | 2026-12-13 | Expo SDK 58; Expo Go/simülatörde gözle açılış henüz denenmedi (bundle export doğrulandı) |
| 02 | Tasarım sistemi ve tema | ✅ Tamamlandı | 2026-12-13 | 8 bileşen + UI kit; simülatörde (Expo Go) light/dark gözle doğrulandı. Ekran görüntüleri kırpılmış ara görseller, nihai görseller adım 09'da |
| 03 | Veri katmanı (SQLite + Drizzle) | ✅ Tamamlandı | 2026-12-13 | 4 tablo, migration, 4 repository; repository kapsamı %100. Cihazda migration açılışı henüz gözle doğrulanmadı |
| 04 | Pomodoro zamanlayıcı | ✅ Tamamlandı | 2026-12-13 | Simülatörde başlat + arka plan doğrulandı (süre doğru). Kapalı uygulamada bildirim gerçek cihazda doğrulanmadı |
| 05 | Alışkanlık takibi | ✅ Tamamlandı | 2026-12-13 | Streak + tarih kapsamı %100, 3 saat diliminde test; gece yarısı geçişi testli. Ekran simülatörde açıldı, form simülatörde elle doldurulamadı (testle doğrulandı) |
| 06 | İstatistikler | ✅ Tamamlandı | 2026-12-13 | Simülatörde demo veriyle doğrulandı (bar, donut, 365 günlük ısı haritası tek SVG); ekran görüntüleri docs/media |
| 07 | Bildirimler ve ayarlar | ✅ Tamamlandı | 2026-12-13 | Dil değişimi simülatörde yeniden başlatmadan doğrulandı; JSON gidiş-dönüş testli. Hatırlatıcı bildirimi gerçek cihazda doğrulanmadı |
| 08 | Onboarding ve görsel cila | ✅ Tamamlandı | 2026-12-13 | Onboarding simülatörde yalnızca ilk açılışta göründü ve tamamlandı. 60 fps cihazda gözle doğrulanmadı (animasyonlar Reanimated/UI thread) |
| 09 | Testler, EAS build, README ve yayın | ✅ Tamamlandı | 2026-12-13 | Release v1.0.0 + APK (EAS preview). Tag ile CI build EXPO_TOKEN yetki hatası verdi (token yanlış hesaptan); depo henüz private |

## Alınan kararlar
<!-- Şef: önemli teknik kararları buraya tarihleriyle yaz (ör. "2026-12-01 — Grafik kütüphanesi olarak X seçildi, çünkü ...") -->
- 2026-12-13 — Kullanıcı tüm adımların gece boyunca kesintisiz yürütülmesini istedi: her adım yeşil olunca sormadan commit + push onayı verdi; belirsiz kararları şef verir ve buraya yazar.
- 2026-12-13 — Expo SDK 58 (RN 0.88, React 19.3, TS 6). Rotalar şablondaki `src/app/` yerine kök `app/` altında (CLAUDE.md mimarisi).
- 2026-12-13 — Sekmeler `expo-router/js-tabs` + Ionicons (şablonun `NativeTabs`'i yerine): özelleştirilebilir sekme çubuğu ve Expo Go uyumu için.
- 2026-12-13 — `web.output: static` (offline uygulama, GitHub Pages demosu için). Şablonun `reactCompiler` ve `typedRoutes` ayarları korundu.
- 2026-12-13 — Prettier biçim denetimi CI'da (`format:check`). Sürüm `0.1.0`; `1.0.0` adım 09'da.
- 2026-12-13 — Tema: `primary` indigo, faz renkleri ayrı token (`phaseFocus` terracotta, `phaseShortBreak` teal, `phaseLongBreak` mavi); sistem yazı tipi; `useTheme()` sağlayıcı dışında hata fırlatır. Gölgeler RN `boxShadow` ile.
- 2026-12-13 — `Sheet` ek kütüphanesiz (RN `Modal` + Reanimated giriş); sürükleyerek kapatma ve klavye kaçınma yok (gerekirse adım 05/08).
- 2026-12-13 — Jest'te Reanimated için resmi `react-native-reanimated/jest/resolver` kullanılıyor.
- 2026-12-13 — `(dev)` rota grubu `__DEV__` dışında ana sayfaya yönlendirir; adım 09'da web export çıktısında `/ui-kit` kontrol edilecek.
- 2026-12-13 — Veri katmanı: `expo-sqlite` + Drizzle; migration'lar `npm run db:generate` ile `src/db/migrations/` altına üretilir (commit edilir), açılışta `useMigrations` ile çalışır. Yeni migration sonrası Metro `npx expo start -c` ile başlatılmalı (`.sql` inline-import önbelleği).
- 2026-12-13 — Test stratejisi (03-T3): repository testleri Node'da gerçek SQLite ile (`better-sqlite3` bellek içi + aynı migration dosyaları, `src/db/testing.ts`). Repository'ler global `db` import etmez; `db: Database` ilk parametredir.
- 2026-12-13 — Şema kararları: integer autoincrement id; zaman damgaları epoch ms; `targetDays` 0 = Pazar … 6 = Cumartesi; oturum aralığı `startedAt` üzerinden `[from, to)` (gece yarısını aşan oturum başladığı güne sayılır); `tags.name` unique değil.
- 2026-12-13 — Web demosu kapsam dışı: expo-sqlite web'de wasm + COOP/COEP başlıkları ister, GitHub Pages veremez (BACKLOG'a yazıldı). Dağıtım hedefi APK.
- 2026-12-13 — Plan değişikliği: i18n altyapısı (07-T4) adım 04 öncesine çekildi; ekranlar baştan `t()` ile yazılıyor. Adım 07'de yalnızca dil ayarı ve kalıcılığı kalıyor.
- 2026-12-13 — Kalıcı store'lar (zamanlayıcı, ayarlar): Zustand `persist` + `expo-sqlite/kv-store` (ek native paket yok).
- 2026-12-13 — Zamanlayıcı: saf durum makinesi (`timerMachine.ts`, `Date.now()` çağırmaz) + Zustand store; UI'daki 250 ms interval yalnızca yeniden çizim içindir. `pause`/`skip`/`reset` önce `tick` yapar. Otomatik sonraki faz yok (adım 07 ayarı).
- 2026-12-13 — Oturum kaydı: doğal bitiş `completed: true`; ≥60 sn odak yarıda kesilirse `completed: false`; molalar yarıda kesilirse kaydedilmez. `elapsedSec` duraklatma hariç gerçek süredir (istatistikler bunu kullanır). Uygulama kapalıyken biten faz açılışta telafi edilir.
- 2026-12-13 — Bitiş sesi ayrı ses dosyası yerine faz sonu yerel bildirimiyle gelir (sabit bildirim kimliği → çift bildirim yok); ön planda ek olarak haptic. Bildirim izni ilk başlatmada istenir (adım 08'de onboarding'e taşınacak).
- 2026-12-13 — Expo Router'da `unstable_settings.initialRouteName = '(tabs)'` zorunlu; yoksa `(dev)` grubu açılış ekranı oluyordu (simülatörde yakalandı).
- 2026-12-13 — Alışkanlıklar: tarih anahtarı cihazın yerel günü (`YYYY-MM-DD`), anahtar aritmetiği UTC ile (DST güvenli). Hedef dışı günde işaretleme UI'da kapalı; streak hedef dışı günleri atlar, bugün işaretsizken dünkü seri korunur. Sıralama sürükle-bırak yerine uzun bas menüsüyle (ek kütüphane yok).
- 2026-12-13 — Grafik kütüphanesi (06-T2): yok — grafikler `react-native-svg` ile elle çiziliyor (yeni bağımlılık ve Expo Go riski yok; bar/donut/ısı haritası basit).
- 2026-12-13 — İstatistikler: odak süresi yalnızca `type = focus` oturumlarının `elapsedSec` toplamı; oturum `startedAt`'in yerel gününe sayılır. Haftanın ilk günü dile göre (tr Pazartesi, diğerleri Pazar). Isı haritası eşikleri 1/25/50/100 dk. Demo verisi (`__DEV__` butonu) deterministik ve İngilizce adlı (README görselleri için).
- 2026-12-13 — Ayarlar: Zustand `persist` (kv-store); süre değişikliği idle fazda hemen, çalışan fazda sonraki fazda uygulanır. `ThemeProvider` kontrollü prop'larla store'a kök layout'ta bağlanır (`src/ui` → `src/features` bağımlılığı yok). Açılış, migration + ayar rehidrasyonu bitene kadar bekler (tema/dil titremesi yok).
- 2026-12-13 — Yedekleme: JSON dışa aktarma (`expo-file-system` + `expo-sharing`), içe aktarma (`expo-document-picker`) elle yazılmış doğrulama (zod yok) + tek transaction; içe aktarma çalışan zamanlayıcıyı sıfırlar ve geçersiz seçili etiketi temizler.
- 2026-12-13 — Otomatik sonraki faz kök abonelikle (`autoAdvance`); rehidrasyonla biten fazı ilerletmez; titreşimi ilerletirken kendisi verir.
- 2026-12-13 — Onboarding: `Stack.Protected` guard (`onboardingCompleted`); bildirim izni son sayfada istenir, reddedilse de devam edilir. `__DEV__` ayarlarında "Onboarding'i sıfırla" (README görselleri için).
- 2026-12-13 — EAS: `eas.json` (preview = APK), sürüm kaynağı `app.json` (1.0.0). Proje `@efenlbnt/focusflow` olarak bağlandı. `v*` tag'i CI'da Android APK build'ini tetikler (`EXPO_TOKEN` secret).
- 2026-12-13 — Test kapsamı: CI `npm run test:coverage`; global eşik satır/statement %85, dal/fonksiyon %75; saf mantık dosyalarında (timerMachine, sessionRecorder, streak, date, aggregate, backup) dosya başı %90. `testTimeout` 15 sn (soğuk önbellekte UI testleri).
- 2026-12-13 — Uygulama ikonu özgün (indigo zemin + odak halkası), SVG kaynaklarından `scripts/generate-icons.mjs` ile üretilir. Kimlik: `com.efenlbnt.focusflow`.

## Son oturum
- 2026-12-13 (gece, tek koşu): 9 adımın tamamı yürütüldü, her adım ayrı commit + yeşil CI. 421 test, satır kapsamı %89. v1.0.0 Release'i APK ile yayınlandı.
- Kullanıcıya kalanlar: (1) Expo hesabında `efenlbnt` kişisel hesabından yeni bir access token oluşturup `gh secret set EXPO_TOKEN` ile güncellemek (tag ile CI build'i için); (2) portfolyo için depoyu public yapmak (README'deki APK bağlantısı ancak o zaman herkese açılır); (3) gerçek telefonda doğrulama: uygulama kapalıyken faz sonu bildirimi, günlük hatırlatıcı, Android'de bildirim sesi ayarı, animasyon akıcılığı.
- Sıradaki: BACKLOG'daki fikirler (widget, Live Activity, senkron, web demo, backfill).
