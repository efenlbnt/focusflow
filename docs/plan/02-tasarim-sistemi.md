# Adım 02 — Tasarım sistemi ve tema

**Proje:** FocusFlow · **Bağımlılık:** Adım 01 · **Tahmini süre:** 1 gün

## Hedef
Tüm ekranlarda kullanılacak tutarlı tasarım dili: renkler, tipografi, temel bileşenler, light/dark.

## Görevler
Gruplar sırayla yürür (A → B → C). Aynı gruptaki görevler paralel ajanlara verilebilir.

### Grup A (tek görev)
- [ ] **T1** · `rn-ui` — `src/ui/theme`: renk token'ları (light/dark), tipografi ölçeği, boşluk, köşe yarıçapı, gölge. `useTheme` hook'u, sistem temasını takip + manuel seçim.

### Grup B (paralel çalışabilir)
- [ ] **T2** · `rn-ui` — Temel bileşenler: `Text`, `Button` (primary/secondary/ghost, haptic), `Card`, `IconButton`, `Chip`, `ProgressRing` (SVG, animasyonlu), `EmptyState`, `Sheet`.
- [ ] **T3** · `rn-test` — Bileşen render/etkileşim testleri (Button onPress, disabled durum).

### Grup C (tek görev)
- [ ] **T4** · `rn-ui` — Geliştirme için `app/(dev)/ui-kit.tsx` vitrin ekranı (sadece `__DEV__`).

### Kapanış
- [ ] **T5** · `code-reviewer` — Adımın diff'ini incele; kritik bulgular ilgili ajana düzelttirilir.

## Kabul kriterleri
- [ ] Tüm bileşenler light/dark'ta doğru görünüyor
- [ ] UI kit ekran görüntüsü `docs/media/` altında
- [ ] Lint, test ve build yeşil
- [ ] `docs/PROGRESS.md` güncellendi
