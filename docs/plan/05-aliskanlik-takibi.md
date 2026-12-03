# Adım 05 — Alışkanlık takibi

**Proje:** FocusFlow · **Bağımlılık:** Adım 04 · **Tahmini süre:** 1.5 gün

## Hedef
Günlük alışkanlık listesi, tek dokunuşla işaretleme, streak'ler ve alışkanlık yönetimi.

## Görevler
Gruplar sırayla yürür (A → B → C). Aynı gruptaki görevler paralel ajanlara verilebilir.

### Grup A (paralel çalışabilir)
- [ ] **T1** · `state-data` — Saf fonksiyonlar: güncel streak, en uzun streak (hedef günleri dikkate alarak — ör. sadece hafta içi), tamamlanma oranı. Zustand store.
- [ ] **T2** · `rn-test` — Streak testleri: hedef dışı günler streak'i bozmaz, bugün henüz işaretlenmediyse dünkü streak korunur, saat dilimi/gece yarısı sınırı.

### Grup B (tek görev)
- [ ] **T3** · `rn-ui` — Alışkanlıklar ekranı: bugünün listesi, dokun-işaretle (animasyon + haptic), streak rozeti, son 7 gün mini noktaları; alışkanlık ekle/düzenle sheet'i (ad, emoji/ikon, renk, hedef günler); uzun bas → sırala/arşivle.

### Kapanış
- [ ] **T4** · `code-reviewer` — Adımın diff'ini incele; kritik bulgular ilgili ajana düzelttirilir.

## Kabul kriterleri
- [ ] Streak hesaplamaları testlerle doğrulanmış
- [ ] Gece yarısı geçince liste yeni güne geçiyor (uygulama açıkken de)
- [ ] Lint, test ve build yeşil
- [ ] `docs/PROGRESS.md` güncellendi
