# Adım 03 — Veri katmanı (SQLite + Drizzle)

**Proje:** FocusFlow · **Bağımlılık:** Adım 02 · **Tahmini süre:** 1 gün

## Hedef
Odak oturumları, etiketler, alışkanlıklar ve alışkanlık kayıtları için tipli, migration'lı veritabanı.

## Görevler
Gruplar sırayla yürür (A → B → C). Aynı gruptaki görevler paralel ajanlara verilebilir.

### Grup A (tek görev)
- [ ] **T1** · `state-data` — Drizzle şeması: `tags` (ad, renk), `focus_sessions` (başlangıç, bitiş, planlanan süre, tür: focus/short_break/long_break, tag_id, tamamlandı mı), `habits` (ad, ikon, renk, hedef günler, sıra, arşiv), `habit_logs` (habit_id, tarih `YYYY-MM-DD`, unique). Migration kurulumu ve uygulama açılışında çalıştırma.

### Grup B (paralel çalışabilir)
- [ ] **T2** · `state-data` — Repository fonksiyonları (CRUD + tarih aralığı sorguları).
- [ ] **T3** · `rn-test` — Repository testleri (Node'da `better-sqlite3` ile Drizzle veya expo-sqlite mock stratejisi — rn-architect ile kararlaştırıp PROGRESS'e yaz).

### Kapanış
- [ ] **T4** · `code-reviewer` — Adımın diff'ini incele; kritik bulgular ilgili ajana düzelttirilir.

## Kabul kriterleri
- [ ] Uygulama ilk açılışta migration'ı çalıştırıyor
- [ ] Repository testleri geçiyor
- [ ] Tüm tipler şemadan türetiliyor
- [ ] Lint, test ve build yeşil
- [ ] `docs/PROGRESS.md` güncellendi
