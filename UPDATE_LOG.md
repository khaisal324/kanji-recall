# Update Log — ZuttoKanji (`v57` – `v71`)

Ringkasan lengkap seluruh pembaruan, fitur baru, migrasi database Supabase, dan perbaikan bug yang dikerjakan sejak **22 Desember 2026** hingga **24 Desember 2026** pada proyek **ZuttoKanji** (`https://khaisal324.github.io/kanji-recall/`).

---

## Ringkasan Rilis GitHub (`main`)

| Tanggal | Versi | Commit | Fokus Utama |
|---|---|---|---|
| 2026-12-22 | `v57` | `1b30342` | Transfer proyek, rebrand ZuttoKanji, Rapor Guru, Arsip Leaderboard, Rotary Day Dial, Mood, Perjalanan N4, Trofi & UX Mobile |
| 2026-12-23 | `v58` | `821b4c0` | Fitur baru Bunpou (500 frasa / 25 Bab), navigasi tengah **Renshuu!**, progres N4 3 pilar, dan pemolesan UI Arena PvP |
| 2026-12-24 | `v59` | `1a311a5` | Multi-Mode PvP (Kanji, Kotoba, Bunpou) & perbaikan bug fatal submit romaji di PvP/Ujian |
| 2026-12-24 | `v60–v71` | `e773713` | Security hardening, Speed/SW/WebP, UX & Mode Belajar, Analisis ala Anki, Toko Koin, Lapor Soal (anti-duplikat), Traffic Admin, Pemisahan Rapor Guru vs Panel Admin, Daftar Murid/Guru, & Spot Promo Listening |

---

## Rincian Pembaruan

### 1. Setup Proyek, Transfer & Integrasi GitHub (`22 Des 2026`)
- Ekstraksi arsip proyek terbaru ke workspace lokal dan penghubungan langsung ke repositori GitHub `khaisal324/kanji-recall` (`origin/main`) dengan deploy otomatis GitHub Pages.
- Pemulihan 3 file penting tanpa mengganggu situs produksi yang sedang dipakai siswa.
- Konfigurasi akses akun `khaisalpp@gmail.com` sebagai **Admin** dan pemilik grup kelas **9-3** di Supabase.

### 2. Rebrand ZuttoKanji, UI Mobile, Piringan Day & Rapor Guru (`v57` · `1b30342`)
- **Identitas & Desain**: Rebrand ke **ZuttoKanji** dengan logo resmi Zutto Nihongo, jarak antar kartu seragam di Beranda, dan penyelarasan desain lintas fitur (Kanji sebagai patokan).
- **Perjalanan Menuju N4 (Kura-kura)**: Progress bar visual kura-kura menuju garis finish N4 + kartu **Saran Langkah Selanjutnya** otomatis berdasarkan progres siswa.
- **Arsip Leaderboard Harian**: Papan peringkat kini bisa melihat riwayat peringkat tanggal-tanggal sebelumnya (WIB) ketika diminta.
- **Profil Publik & Trofi Harian**: Klik nama pemain di leaderboard untuk melihat profil & koleksi trofi podium (Emas/Perak/Perunggu); ringkasan trofi juga tampil di Beranda.
- **Rapor Guru & Ekspor Excel (`.xlsx`)**:
  - Kolom **Nama Asli** di profil siswa (tampil di rapor guru tanpa memaksa ubah username).
  - Otomatis memilih **attempt nilai tertinggi** per materi (Day) yang ditugaskan, lengkap dengan durasi, format timer, timeout, jumlah attempt, dan catatan sesi batal.
- **Piringan Putar Day (*Rotary Dial*) & Mood Latihan**:
  - Pemilih Day bergaya piringan kotak dengan geseran licin, momentum, loop, dan bunyi klik halus (*tick*).
  - Pilihan **Mood**: **Santai** (50% soal, pemanasan) vs **Serius** (100% soal, masuk nilai rapor guru).
  - Indikator neon hijau (pop) saat benar & merah (shake) saat salah + otomatis lanjut saat jawaban benar di kuis Kanji & Kotoba.

### 3. Ekspansi Materi Bunpou, Navigasi Renshuu! & UI PvP (`v58` · `821b4c0`)
- **Fitur Baru: Bunpou (Pola Kalimat)**:
  - 500 frasa dari *Minna no Nihongo I*, dirapikan dan dibagi merata menjadi **25 Bab × 20 frasa**.
  - Aturan pengetikan ketat menyerupai keyboard Jepang (`wo`, `ha`, `he` partikel; pembedaan vokal panjang `ou` vs `oo`; toleransi spasi).
- **Navigasi Bawah Mobile Baru**:
  - Tombol utama di tengah diubah menjadi **Renshuu!** yang memunculkan popup 3 pilihan latihan (**Kotoba** kiri · **Kanji** tengah · **Bunpou** kanan), serta pintasan **PvP** di sebelah Beranda.
- **Progres N4 3 Pilar**: Progress kura-kura di Beranda kini mencakup **3.077 item** (887 Kanji · 1.690 Kotoba · 500 Bunpou).
- **UI Arena PvP**: Hero banner hijau, strip statistik, dan kartu mode tanding lebih berisi dan rapi.

### 4. Multi-Mode PvP & Fix Bug Fatal Romaji (`v59` · `1a311a5`)
- **Multi-Mode PvP (Duel 1v1 & Tanding Grup)**:
  - Bank soal `kanji_pvp.bank` diisi penuh: 887 Kanji, 1.690 Kotoba (4 pilihan jawaban deterministik), dan 500 Bunpou (normalisasi kana/romaji ketat).
  - Pemain bisa memilih tanding **Kanji**, **Kotoba**, atau **Bunpou** di lobi Duel & Grup.
- **Fix Bug Fatal Submit Jawaban (`app.js`, `exam.js`)**:
  - Memperbaiki kondisi `looksRomaji ||` yang sebelumnya menyebabkan jawaban romaji salah (termasuk `"zz-lewati"`) terdeteksi benar saat menekan Enter di PvP & Mode Ujian.

### 5. Security, Speed, UX, Anki Analytics, Toko Koin, Lapor Soal & Pemisahan Dashboard (`v60–v71` · `e773713`)
- **Security Upgrade (`v60`)**:
  - Memperbaiki `security_definer_view` pada `public.leaderboard` (`security_invoker = true`) — 0 ERROR di Supabase Security Advisors.
  - Mencabut akses `PUBLIC`/`anon` pada 6 RPC sensitif `SECURITY DEFINER`.
  - Trigger anti-cheat `trg_validate_kanji_quiz_event` (menolak skor `correct > total`, angka negatif, atau payload > 500 KB).
  - Penambahan `Content-Security-Policy` & `strict-origin-when-cross-origin` di `index.html`.
- **Lebih Ringan & Cepat (`v60`)**:
  - Kompresi logo `logo-zutto.jpg` (30 KB) → `logo-zutto.webp` (2,2 KB).
  - Lazy-load `radicals.js` (21 KB) hanya saat Pustaka Kanji dibuka.
  - Service Worker (`sw.js`, cache `zuttokanji-v71`) dengan strategi *network-first* untuk HTML & *stale-while-revalidate* untuk aset statis.
- **Analisis Belajar ala Anki (`v60`)**:
  - KPI Streak + Best Streak, Akurasi rata-rata, Hari aktif 90h, Total sesi.
  - Heatmap aktivitas 90 hari (13×7), grafik tren 14 hari, breakdown maturity N4 (3.077 item), serta **Top 10 Kartu Lemah** + tombol 1-klik **Latih ulang kartu lemah ↗**.
- **Toko Koin & Kosmetik (`v61`)**:
  - Schema terisolasi `kanji_shop` (RLS aktif, idempotent per `ref_key`, batas harian 160 koin/hari): absen harian (+10), selesai latihan (+10/+20/+30), PvP (+15/+25).
  - 13 item kosmetik 0 KB (CSS/SVG): 5 Skin Kura-kura, 4 Bingkai Profil, 4 Tema Aksen Warna (harga disesuaikan 5×).
- **UX Polish, Ergonomi Tombol & Mode Belajar (`v60–v65`)**:
  - Notifikasi **Toast halus** menggantikan `alert()` browser & tombol **Mute/Unmute Suara** permanen.
  - Penyeragaman tinggi tombol header (`38px` mobile / `36px` desktop), penyembunyian `.status-dot` mengambang di mobile, peningkatan tap target (`38–42px`), perapian tab Toko Koin (1 baris), dan keseimbangan tombol popup Feedback.
  - **Tab Kanji Mode Belajar**: otomatis menyembunyikan Mood & pengaturan Timer saat Belajar dipilih; menambahkan **auto-advance 0,9 detik saat benar**, **neon frame hijau/merah**, dan **efek suara** agar konsisten dengan ketiga mode kuis.
  - **Fix Bug Timer Keluar Room (`v65`)**: keluar dari kuis aktif kini langsung mematikan semua timer (termasuk pengaman global di `show()`) dan langsung membawa user ke layar **Hasil ("Sesi diakhiri")**.
- **Fitur Laporan Kesalahan Soal + Anti-Duplikat (`v63`, `v67`)**:
  - Tombol `⚑` di layar Hasil (Kanji, Kotoba, Bunpou) dan Mode Belajar; otomatis melampirkan soal, kunci, dan jawaban siswa dengan 4 pilihan alasan cepat.
  - Anti-duplikat di Supabase (`kanji_question_reports`): laporan terbuka untuk soal + tag alasan sama otomatis digabung menjadi penghitung `×N pelapor`, sedangkan tag berbeda tetap dicatat terpisah.
- **Dashboard Traffic & Insight Admin (`v64`)**:
  - Pengunjung aktif 15 menit terakhir (`online_now`), DAU/WAU/MAU, total akun & pendaftar baru 7 hari, grafik harian WIB, grafik jam ramai (00–23 WIB), sumber traffic (`referrer`/`utm_source`), pecahan perangkat & OS, halaman terpopuler, funnel, retensi, dan rating.
- **Pemisahan Penuh Rapor Guru vs Panel Admin & Daftar Murid/Guru (`v69–v71`)**:
  - **📋 Rapor Guru** (`#teacherDash`): muncul untuk semua akun Guru (hanya menampilkan rapor grup kelas miliknya sendiri).
  - **🛡️ Panel Admin** (`#adminDash`): **khusus Admin** (`kanji_pvp.admins`), berisi 3 tab (**Traffic & Insight**, **Laporan Soal**, **Kontrol Papan**).
  - **Halaman Peringkat** kembali bersih & ringan (fokus papan peringkat + arsip tanggal).
  - **Pilihan Daftar Murid / Guru**: form pendaftaran akun baru kini menyediakan pilihan **🎓 Murid** atau **👨‍🏫 Guru** (langsung aktif, tetap terisolasi per grup, menolak peran admin di level database).
- **Spot Promo Fitur Listening (`ads.js`, `v66`, `v68`)**:
  - 3 spot non-intrusif anti-CLS (Beranda, Layar Hasil, Pustaka Kanji) yang saat ini menampilkan kartu promo **Fitur Listening / Choukai**, dan siap dialihkan ke Google AdSense kapan saja lewat konfigurasi `window.ZUTTO_ADS`.

---

## Rencana Sesi Coding Selanjutnya (Top 10 Prioritas)

1. Uji produksi paket `v71` di HP nyata (`https://khaisal324.github.io/kanji-recall/`).
2. Tambahkan **Bunpou (Bab 1–25)** ke Rapor Guru & Ekspor Excel (`.xlsx`).
3. Fitur **Tugas Harian / Pengumuman Guru** dari Grup Belajar ke Beranda siswa.
4. **Installable PWA (`manifest.json`)** & cache latihan offline penuh.
5. **Spaced Repetition (SRS)** berjadwal interval seperti Anki.
6. Upgrade **Listening (Choukai)** interaktif langsung di dalam aplikasi.
7. Lengkapi materi **Day 17 & 19** + rapikan variasi jawaban dari data **Laporan Soal**.
8. **Misi Harian & Streak Freeze** di Toko Koin (Fase 2).
9. **Kartu Bagikan Hasil & Trofi (*Share Card*)** untuk WhatsApp/IG/TikTok.
10. Aktivasi monetisasi (**Sponsor / AdSense**) & meta **OpenGraph** SEO.
