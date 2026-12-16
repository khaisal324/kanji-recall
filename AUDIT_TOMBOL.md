# Inventaris tombol — audit statis

Cakupan: elemen button, input button/submit, atau role=button yang tertulis dalam index.html. Referensi nama ID adalah petunjuk, bukan bukti tombol bekerja; delegasi, form, handler inline, dan elemen yang dibuat saat runtime memerlukan uji manual. Tombol pada template JavaScript tidak masuk hitungan ini. Daftar ini tidak cukup untuk menyatakan tombol mati atau seluruh fitur lulus.

Total elemen statis: 48.

| No. | ID | Label / aria | Referensi ID dalam kode | Handler inline |
|---:|---|---|---|---|
| 1 | navHome | Beranda ⌁ | garden.js, vocabulary.js, library.js |  |
| 2 | navLibrary | 文 Jelajahi kanji ↗ | vocabulary.js, library.js |  |
| 3 | navVocab | 語 Kosakata ↗ | vocabulary.js, library.js, index.html (script) |  |
| 4 | navStudy | ♧ Grup belajar ↗ | exam.js, study-group.js, vocabulary.js, library.js, index.html (script) |  |
| 5 | navPvp | ⚔ Adu Kanji ↗ | pvp.js, vocabulary.js, library.js, index.html (script) |  |
| 6 | navLeaderboard | ♛ Leaderboard ↗ | vocabulary.js, library.js, leaderboard.js, index.html (script) |  |
| 7 | animToggle | ⚡ Mode ringan | garden.js |  |
| 8 | themeToggle | ☾ Gelap | garden.js |  |
| 9 | accountOpen | Masuk / Daftar | exam.js, app.js, pvp.js, cloud.js, study-group.js, vocabulary.js, group.js, leaderboard.js |  |
| 10 | mobileHome | ⌂ Beranda | garden.js, library.js |  |
| 11 | mobileLibrary | 漢字一覧 | vocabulary.js, library.js |  |
| 12 | mobileVocab | 語 Kata | vocabulary.js, library.js, index.html (script) |  |
| 13 | mobileStudy | ♧ Grup | study-group.js, vocabulary.js, library.js, index.html (script) |  |
| 14 | mobilePvp | ⚔ Adu | pvp.js, vocabulary.js, library.js, index.html (script) |  |
| 15 | mobileLeaderboard | ♛ Peringkat | vocabulary.js, library.js, leaderboard.js, index.html (script) |  |
| 16 | heroStart | Siapkan latihan ↗ | garden.js |  |
| 17 | learnPromoX | × | learn.js, index.html (script) |  |
| 18 | learnPromoStart | Mulai belajar ringan ↗ | learn.js, index.html (script) |  |
| 19 | gardenClose | × | garden.js, index.html (script) |  |
| 20 | selectAll | Pilih semua | app.js |  |
| 21 | clearDays | Hapus pilihan | app.js |  |
| 22 | modeQuiz | Kuis diuji, ada nilai | learn.js, index.html (script) |  |
| 23 | modeLearn | Belajar kartu, tanpa nilai | learn.js, index.html (script) |  |
| 24 | minus | − | app.js |  |
| 25 | plus | + | app.js |  |
| 26 | start | Mulai latihan ↗ | exam.js, app.js, pvp.js, cloud.js, garden.js, study-group.js, group.js, learn.js, group-race.js, leaderboard.js, vocabulary-data.js, index.html (script) |  |
| 27 | quickStart | ✦   Latihan singkat · 5 soal | garden.js |  |
| 28 | homePvp | Mulai Adu Kanji ↗ | home-online.js, index.html (script) |  |
| 29 | homeBoardLink | Lihat semua ↗ | home-online.js, index.html (script) |  |
| 30 | vocabOpen | Mulai latihan kosakata ↗ | vocabulary.js, index.html (script) |  |
| 31 | homeStudy | Jelajahi grup ↗ | study-group.js, index.html (script) |  |
| 32 | homeExam | Mode ujian ↗ | exam.js, index.html (script) |  |
| 33 | resetStats | Reset statistik | stats.js |  |
| 34 | libraryBack | ← Kembali ke beranda | library.js |  |
| 35 | — | Semua kanji | Tidak ditemukan referensi ID; periksa handler delegasi/inline |  |
| 36 | — | Berdasarkan bushu | Tidak ditemukan referensi ID; periksa handler delegasi/inline |  |
| 37 | — | Bentuk mirip | Tidak ditemukan referensi ID; periksa handler delegasi/inline |  |
| 38 | detailClose | × | library.js |  |
| 39 | sgHome | ← Kembali ke beranda | study-group.js |  |
| 40 | learnBack | ← Kembali ke pengaturan | learn.js |  |
| 41 | learnNext | Lanjut → | learn.js |  |
| 42 | learnSkip | Lewati kartu ini | learn.js |  |
| 43 | learnEnd | Akhiri belajar | learn.js |  |
| 44 | accountClose | × | cloud.js |  |
| 45 | syncNow | Sinkronkan sekarang | cloud.js |  |
| 46 | logout | Keluar | cloud.js |  |
| 47 | — | Masuk → | Tidak ditemukan referensi ID; periksa handler delegasi/inline |  |
| 48 | signup | Buat akun baru | cloud.js |  |

## Yang masih harus diperiksa
- Uji tombol dinamis (survey, kartu kuis, PvP, grup, panel admin, dan dialog akun) dalam keadaan yang relevan, termasuk login dan kondisi error.
- Referensi ID tanpa hasil bukan bukti tombol mati; cek handler pada parent, class, data-* atau form.
- Uji memakai akun/ruang uji khusus agar tidak mengubah data pengguna.

## Temuan analytics terkait
- Diperbaiki: funnel menghitung `pvp_open` dan berlabel PvP dibuka; ini bukan jumlah pertandingan dimulai.
- Diperbaiki: penawaran otomatis survey dibatasi 14 hari sejak ditampilkan atau dikirim; rating manual tetap tersedia.

## Pengujian browser lanjutan
Pengujian Chromium lokal menggunakan browser terisolasi. Panggilan Supabase REST disimulasikan, sehingga hasil berikut bukan uji akun/cloud asli. Jalur yang diuji: pemilihan hari; kuis lewati → hasil → kembali; pilihan dan akhir belajar; X kedua banner dan reload; dialog akun; tab pustaka dan detail kanji; PvP dan leaderboard sebagai tamu; rating bintang/alasan/kirim dan tunda (server tiruan); grup tamu: kembali, masuk, dan buka mode ujian; membuka halaman kosakata; serta navigasi mobile 320 px. **14 skenario lulus.**

Perbaikan setelah ditemukan pada tes: banner belajar dengan atribut `hidden` ternyata masih terlihat karena CSS `display:flex`; tombol kembali grup tamu kehilangan handler karena penggantian `innerHTML`; tombol mode ujian grup memanggil `preventDefault` pada elemen, bukan event. Ketiganya diuji kembali.

Belum diuji: seluruh variasi tombol dinamis, pengiriman rating ke layanan asli, autentikasi nyata, akun/admin, membuat atau bergabung grup, dan pertandingan PvP antar akun. Tidak ada jaminan semua tombol sudah teruji.

SQL setup juga diuji di PostgreSQL lokal PGlite dengan mock roles dan auth Supabase, bukan pada proyek Supabase baru. Sebelumnya gagal karena skema `kanji_pvp` belum ada; setup sekarang membuat skema tersebut. Dijalankan dua kali dan diuji RPC track, feedback, serta survey due. Database lokal bersifat sementara; data pengguna tidak diubah.
