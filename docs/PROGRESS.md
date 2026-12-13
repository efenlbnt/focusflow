# FocusFlow — İlerleme

Durumlar: ⏳ Bekliyor · 🚧 Devam ediyor · ✅ Tamamlandı · ⏸️ Ertelendi

| # | Adım | Durum | Tarih | Not |
|---|---|---|---|---|
| 01 | Proje iskeleti ve CI | ✅ Tamamlandı | 2026-12-13 | Expo SDK 58; Expo Go/simülatörde gözle açılış henüz denenmedi (bundle export doğrulandı) |
| 02 | Tasarım sistemi ve tema | ⏳ Bekliyor | | |
| 03 | Veri katmanı (SQLite + Drizzle) | ⏳ Bekliyor | | |
| 04 | Pomodoro zamanlayıcı | ⏳ Bekliyor | | |
| 05 | Alışkanlık takibi | ⏳ Bekliyor | | |
| 06 | İstatistikler | ⏳ Bekliyor | | |
| 07 | Bildirimler ve ayarlar | ⏳ Bekliyor | | |
| 08 | Onboarding ve görsel cila | ⏳ Bekliyor | | |
| 09 | Testler, EAS build, README ve yayın | ⏳ Bekliyor | | |

## Alınan kararlar
<!-- Şef: önemli teknik kararları buraya tarihleriyle yaz (ör. "2026-12-01 — Grafik kütüphanesi olarak X seçildi, çünkü ...") -->
- 2026-12-13 — Kullanıcı tüm adımların gece boyunca kesintisiz yürütülmesini istedi: her adım yeşil olunca sormadan commit + push onayı verdi; belirsiz kararları şef verir ve buraya yazar.
- 2026-12-13 — Expo SDK 58 (RN 0.88, React 19.3, TS 6). Rotalar şablondaki `src/app/` yerine kök `app/` altında (CLAUDE.md mimarisi).
- 2026-12-13 — Sekmeler `expo-router/js-tabs` + Ionicons (şablonun `NativeTabs`'i yerine): özelleştirilebilir sekme çubuğu ve Expo Go uyumu için.
- 2026-12-13 — `web.output: static` (offline uygulama, GitHub Pages demosu için). Şablonun `reactCompiler` ve `typedRoutes` ayarları korundu.
- 2026-12-13 — Prettier biçim denetimi CI'da (`format:check`). Sürüm `0.1.0`; `1.0.0` adım 09'da.
- 2026-12-13 — `ios.bundleIdentifier` / `android.package` adım 09'da (EAS) eklenecek.

## Son oturum
<!-- Şef: her oturum sonunda 2-3 satırlık özet ve sıradaki adımı yaz -->
