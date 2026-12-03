# Adım 07 — Bildirimler ve ayarlar

**Proje:** FocusFlow · **Bağımlılık:** Adım 06 · **Tahmini süre:** 1 gün

## Hedef
Kişiselleştirilebilir süreler, alışkanlık hatırlatıcıları, tema ve dil ayarları, veri dışa aktarma.

## Görevler
Gruplar sırayla yürür (A → B → C). Aynı gruptaki görevler paralel ajanlara verilebilir.

### Grup A (paralel çalışabilir)
- [ ] **T1** · `state-data` — Ayarlar store'u (kalıcı): odak/kısa/uzun mola süreleri, uzun mola aralığı, otomatik sonraki faz, ses/haptic, tema, dil, hatırlatıcı saati. JSON dışa aktarma/içe aktarma.
- [ ] **T2** · `rn-architect` — Günlük alışkanlık hatırlatıcısı (tekrarlayan yerel bildirim); bildirim izni akışı.

### Grup B (paralel çalışabilir)
- [ ] **T3** · `rn-ui` — Ayarlar ekranı (gruplanmış liste, stepper'lar, saat seçici) + Hakkında (sürüm, GitHub linki).
- [ ] **T4** · `rn-architect` — i18next ile tr/en; cihaz diline göre varsayılan.

### Kapanış
- [ ] **T5** · `code-reviewer` — Adımın diff'ini incele; kritik bulgular ilgili ajana düzelttirilir.

## Kabul kriterleri
- [ ] Süre değişiklikleri bir sonraki fazda uygulanıyor
- [ ] Dil değişimi uygulamayı yeniden başlatmadan çalışıyor
- [ ] Dışa aktarılan JSON tekrar içe aktarılabiliyor
- [ ] Lint, test ve build yeşil
- [ ] `docs/PROGRESS.md` güncellendi
