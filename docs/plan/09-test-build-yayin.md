# Adım 09 — Testler, EAS build, README ve yayın

**Proje:** FocusFlow · **Bağımlılık:** Adım 08 · **Tahmini süre:** 1–1.5 gün

## Hedef
Portfolyoya hazır: indirilebilir APK, mümkünse web demo, güçlü README.

## Görevler
Gruplar sırayla yürür (A → B → C). Aynı gruptaki görevler paralel ajanlara verilebilir.

### Grup A (paralel çalışabilir)
- [ ] **T1** · `rn-test` — Kapsam raporu (`--coverage`), eksik kritik testleri tamamla; CI'da kapsam eşiği.
- [ ] **T2** · `rn-architect` — `eas.json` profilleri (preview APK); GitHub Actions'ta tag'de EAS build tetikleme (opsiyonel). Expo web export'u çalışıyorsa GitHub Pages'e canlı demo.

### Grup B (tek görev)
- [ ] **T3** · `docs-writer` — Final README: GIF demo (zamanlayıcı + alışkanlık işaretleme), ekran görüntüleri (light/dark), mimari diyagram, zamanlayıcı tasarım notu, APK/web demo linkleri. CHANGELOG `v1.0.0`.

### Kapanış
- [ ] **T4** · `code-reviewer` — Adımın diff'ini incele; kritik bulgular ilgili ajana düzelttirilir.

## Kabul kriterleri
- [ ] GitHub Release'te APK linki
- [ ] README'de GIF + en az 4 ekran görüntüsü
- [ ] CI yeşil
- [ ] Lint, test ve build yeşil
- [ ] `docs/PROGRESS.md` güncellendi

## Kullanıcıdan beklenen
- EAS için Expo hesabı (ücretsiz) oluşturup `eas login` yapman gerekir
- Expo token'ını GitHub Secrets'a sen eklersin
