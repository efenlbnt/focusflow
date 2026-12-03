# Adım 01 — Proje iskeleti ve CI

**Proje:** FocusFlow · **Bağımlılık:** Yok · **Tahmini süre:** 0.5 gün

## Hedef
Expo Go'da açılan, sekmeli navigasyonu olan, lint/test/typecheck'i CI'da koşan iskelet.

## Görevler
Gruplar sırayla yürür (A → B → C). Aynı gruptaki görevler paralel ajanlara verilebilir.

### Grup A (tek görev)
- [ ] **T1** · `rn-architect` — `create-expo-app` (TypeScript şablonu) geçici bir klasörde oluştur ve bu klasöre taşı (CLAUDE.md, docs/ ve .claude/ korunmalı). expo-router sekmeleri: Odak · Alışkanlıklar · İstatistik · Ayarlar. TS strict, ESLint + Prettier, path alias `@/`.

### Grup B (paralel çalışabilir)
- [ ] **T2** · `rn-architect` — `.github/workflows/ci.yml`: install, lint, typecheck, test.
- [ ] **T3** · `rn-test` — Jest (jest-expo) + RNTL kurulumu, `jest.setup.ts`, örnek bir smoke test.

### Grup C (tek görev)
- [ ] **T4** · `docs-writer` — README taslağı, MIT LICENSE.

### Kapanış
- [ ] **T5** · `code-reviewer` — Adımın diff'ini incele; kritik bulgular ilgili ajana düzelttirilir.

## Kabul kriterleri
- [ ] `npx expo start` ile Expo Go'da 4 sekme görünüyor
- [ ] `npm test`, `npm run lint`, `npm run typecheck` geçiyor
- [ ] `git init` + ilk commit
- [ ] Lint, test ve build yeşil
- [ ] `docs/PROGRESS.md` güncellendi

## Kullanıcıdan beklenen
- Telefonunda Expo Go yüklü olmalı veya iOS Simulator / Android emülatör hazır olmalı
