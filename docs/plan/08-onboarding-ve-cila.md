# Adım 08 — Onboarding ve görsel cila

**Proje:** FocusFlow · **Bağımlılık:** Adım 07 · **Tahmini süre:** 1 gün

## Hedef
İlk izlenimi güçlendiren onboarding ve tüm uygulamada akıcı animasyonlar.

## Görevler
Gruplar sırayla yürür (A → B → C). Aynı gruptaki görevler paralel ajanlara verilebilir.

### Grup A (paralel çalışabilir)
- [ ] **T1** · `rn-ui` — 3 sayfalık onboarding (ilk açılışta), bildirim izni isteği onboarding sonunda.
- [ ] **T2** · `rn-ui` — Animasyon turu: liste ekleme/silme layout animasyonları, sekme geçişleri, alışkanlık işaretleme konfeti/mikro etkileşim.

### Grup B (paralel çalışabilir)
- [ ] **T3** · `rn-architect` — Uygulama ikonu, splash ekranı, `app.json` meta verileri.
- [ ] **T4** · `rn-test` — Onboarding akışı testi.

### Kapanış
- [ ] **T5** · `code-reviewer` — Adımın diff'ini incele; kritik bulgular ilgili ajana düzelttirilir.

## Kabul kriterleri
- [ ] Onboarding yalnızca ilk açılışta görünüyor
- [ ] 60 fps (Reanimated UI thread) — gözle kontrol
- [ ] Lint, test ve build yeşil
- [ ] `docs/PROGRESS.md` güncellendi
