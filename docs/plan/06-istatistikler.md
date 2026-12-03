# Adım 06 — İstatistikler

**Proje:** FocusFlow · **Bağımlılık:** Adım 05 · **Tahmini süre:** 1.5 gün

## Hedef
Odak ve alışkanlık verisinin görsel özeti: haftalık grafik, etiket dağılımı, yıllık ısı haritası.

## Görevler
Gruplar sırayla yürür (A → B → C). Aynı gruptaki görevler paralel ajanlara verilebilir.

### Grup A (paralel çalışabilir)
- [ ] **T1** · `state-data` — Saf toplama fonksiyonları: günlük/haftalık odak dakikası, etiket bazlı dağılım, gün bazlı yoğunluk (ısı haritası için 0–4 seviye), en verimli saat.
- [ ] **T2** · `rn-architect` — Grafik kütüphanesi kararı (gifted-charts vs victory-native: Expo Go uyumluluğu, görünüm) — PROGRESS'e kararı yaz.

### Grup B (paralel çalışabilir)
- [ ] **T3** · `rn-ui` — İstatistik ekranı: özet kartları (bugün, bu hafta, streak), haftalık odak bar grafiği (hafta değiştirilebilir), etiket donut grafiği, GitHub tarzı 12 aylık ısı haritası (SVG), alışkanlık başına tamamlanma yüzdeleri.
- [ ] **T4** · `rn-test` — Toplama fonksiyonu testleri.

### Kapanış
- [ ] **T5** · `code-reviewer` — Adımın diff'ini incele; kritik bulgular ilgili ajana düzelttirilir.

## Kabul kriterleri
- [ ] Boş veride anlamlı boş durumlar
- [ ] Isı haritası 365 günü performanslı çiziyor
- [ ] Ekran görüntüsü `docs/media/`
- [ ] Lint, test ve build yeşil
- [ ] `docs/PROGRESS.md` güncellendi

## Şefe notlar
- Demo verisi üreten bir `__DEV__` butonu README görselleri için çok işe yarar.
