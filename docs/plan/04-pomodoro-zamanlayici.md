# Adım 04 — Pomodoro zamanlayıcı

**Proje:** FocusFlow · **Bağımlılık:** Adım 03 · **Tahmini süre:** 2 gün

## Hedef
Uygulamanın kalbi: güvenilir, güzel ve arka planda doğru çalışan odak zamanlayıcısı.

## Görevler
Gruplar sırayla yürür (A → B → C). Aynı gruptaki görevler paralel ajanlara verilebilir.

### Grup A (paralel çalışabilir)
- [ ] **T1** · `state-data` — Saf zamanlayıcı durum makinesi: durumlar `idle → running → paused → finished`, fazlar focus/short/long break, 4 odakta bir uzun mola, zaman damgası tabanlı kalan süre hesaplama. Zustand store + durumun kalıcı saklanması (uygulama kapanıp açılınca devam).
- [ ] **T2** · `rn-test` — Durum makinesi için kapsamlı testler (duraklat/devam, faz geçişleri, uygulama 10 dk arka planda kaldıktan sonra kalan süre, faz süresi aşıldıysa otomatik bitiş).

### Grup B (paralel çalışabilir)
- [ ] **T3** · `rn-ui` — Odak ekranı: büyük animasyonlu `ProgressRing`, kalan süre, başlat/duraklat/atla/sıfırla, etiket seçici chip'ler, faz göstergesi (●●○○). Bitişte haptic + ses.
- [ ] **T4** · `state-data` — Faz bittiğinde oturumun `focus_sessions` tablosuna yazılması; etiket CRUD.

### Grup C (tek görev)
- [ ] **T5** · `rn-architect` — Zamanlayıcı başlarken bitiş anına yerel bildirim planla (expo-notifications); duraklat/iptal'de bildirimi iptal et.

### Kapanış
- [ ] **T6** · `code-reviewer` — Adımın diff'ini incele; kritik bulgular ilgili ajana düzelttirilir.

## Kabul kriterleri
- [ ] Uygulama arka plana atılıp 5 dk sonra açılınca süre doğru
- [ ] Faz bittiğinde uygulama kapalıyken bildirim geliyor
- [ ] Durum makinesi testleri %90+ kapsam
- [ ] Lint, test ve build yeşil
- [ ] `docs/PROGRESS.md` güncellendi

## Şefe notlar
- Bu adım portfolyonun teknik vitrini; README'de 'zaman damgası tabanlı zamanlayıcı' yaklaşımı ayrıca anlatılmalı.
