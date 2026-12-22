# 漢 Kanji Recall

Aplikasi latihan kosakata kanji JFT untuk belajar mandiri dan bermain bersama secara online.

**Situs:** [Kanji Recall](https://khaisal324.github.io/kanji-recall/)

## Materi

Tersedia **887 entri kosakata** dari PDF Day 1–16 dan Day 18–28. Day 17 belum tersedia karena PDF-nya belum disertakan. Pustaka juga memuat 509 karakter kanji unik.

Selain memilih hari, latihan pribadi menyediakan tiga kategori gabungan dari seluruh materi yang tersedia: **kata kerja**, **kata sifat-i**, dan **kata sifat-na**. Kosakata yang berulang dalam kategori digabungkan. Beberapa kategori dapat dipilih bersamaan; pilihan kategori terpisah dari pilihan hari.

## Fitur

### Latihan pribadi

- Pilih satu atau beberapa hari, atau kategori gabungan. Soal diacak dan jumlah soal otomatis menyesuaikan total kosakata terpilih; jumlah tersebut tetap bisa diubah.
- Ketik cara baca dalam hiragana atau romaji. Lihat jawaban benar dan arti setelah menjawab.
- Pilih timer untuk seluruh sesi, timer per soal, atau tanpa batas waktu. Jawaban yang terlambat dan soal yang kehabisan waktu dihitung salah.
- Setelah sesi selesai, lihat jumlah benar, akurasi, jumlah timeout, rincian per hari, dan kata yang perlu diulang. Mastery per hari mengikuti jawaban terakhir untuk setiap kata.

### Kosakata Indonesia → Jepang (preview terbatas)

Mode pilihan ganda terpisah: pertanyaan dalam bahasa Indonesia, empat pilihan dalam hiragana atau katakana, beberapa hari, jumlah soal dan timer per soal. Kata kerja menggunakan bentuk kamus. Statistik dan mastery tersimpan terpisah dari kanji; jika masuk akun, progres disinkronkan. Sesi kosakata tidak dihitung dalam leaderboard kanji.

**Cakupan:** 1.690 butir dari 27 PDF (Day 1–16, 18, 20–29) tersedia. Day 17 dan 19 belum diterima. Terjemahan dipilih untuk latihan dan mungkin bergantung pada konteks. Materi mengikuti PDF dan beberapa istilah mungkin berada di luar N5/N4; mastery hanya mencakup hari yang tersedia.

Sebagian pemeriksaan kosakata dan pengelompokan menggunakan data komunitas [OpenJLPT](https://github.com/evanclan/OpenJLPT), berlisensi [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); data diturunkan dari JMdict dan daftar Jonathan Waller. Tingkat N5/N4 merupakan perkiraan komunitas, bukan daftar resmi JLPT.

### Pustaka kanji

Cari kanji, kosakata, atau arti, filter berdasarkan hari, dan jelajahi berdasarkan bushu atau bentuk yang mirip. Buka karakter untuk melihat contoh kosakatanya.

### Online: PvP 1 vs 1

- Buat room berkode atau cari lawan otomatis. Kedua pemain menggunakan permainan poin dan animasi kura-kura yang sama dengan mode ramai-ramai; tidak ada lagi sistem tiga hati di room baru.
- Host room privat memilih hari, jumlah soal, dan waktu per soal. Pencarian otomatis menggunakan 10 soal dari semua hari dan 15 detik per soal.
- Jawaban benar memperoleh hingga 100 poin berdasarkan kecepatan; salah atau timeout mendapat 0. Setelah soal habis, skor tertinggi menang; skor sama seri.
- Pemain yang sengaja keluar kalah. Jika koneksi terputus, pemain punya 30 detik untuk kembali; jika gagal, ia kalah dan lawan yang tersisa menang. Penilaian, waktu dan status ditetapkan server.
- Riwayat 1 vs 1 dan badge lawan tersedia. Nilai untuk leaderboard harian tetap memakai jumlah benar dan akurasi, bukan total poin kecepatan room.

### Online: main ramai-ramai

Di halaman **PvP**, pilih **Buat room → Ramai-ramai**. Host memilih hari, waktu per soal, dan room publik atau privat. Bagikan kode room atau gunakan daftar room publik. Halaman PvP juga menyediakan pencarian otomatis 1 vs 1 dan kolom kode untuk kedua jenis room.

- Minimal 2 dan maksimal **40 pemain**, serta maksimal 40 spectator tambahan. Pengunjung berkode dapat memilih masuk sebagai pemain atau spectator; room publik yang sudah bermain dapat ditonton.
- Semua pemain menjawab soal yang sama hingga jumlah soal yang diatur host habis. Batas maksimal jumlah soal menyesuaikan materi hari yang dipilih. Tidak ada eliminasi atau sistem hati pada mode ini.
- Jawaban benar memperoleh hingga 100 poin per soal. Poin berkurang secara proporsional terhadap waktu yang dipakai; jawaban salah atau timeout mendapat 0 poin. Penghitungan berdasarkan waktu penerimaan di server, sehingga latensi jaringan dapat memengaruhi poin.
- Skor diperbarui setiap soal berakhir. Setelah sesi selesai, leaderboard room menampilkan semua pemain dan menandai tiga peringkat teratas. Skor yang sama berbagi peringkat.
- Pemain yang sengaja meninggalkan pertandingan kalah. Pemain yang terputus punya 30 detik untuk menyambung kembali; jika hanya satu pemain tersisa, ia langsung menang. Jika seluruh pemain kehilangan koneksi tepat bersamaan, pertandingan berakhir tanpa pemenang.
- **Status uji:** alur dan aturan telah diuji dengan simulasi; kestabilan dengan 40 pengguna nyata secara bersamaan belum teruji. Hasil mode ramai-ramai **belum masuk leaderboard atau riwayat PvP 1 vs 1**.

### Akun, leaderboard, dan badge

- Masuk atau daftar menggunakan email dan kata sandi untuk bermain online dan menyimpan statistik di Supabase. Statistik yang tersimpan di browser digabungkan ke akun saat masuk.
- Leaderboard harian menggabungkan hasil latihan pribadi dan PvP 1 vs 1, menggunakan skor **jumlah benar × akurasi**, dan direset pukul **00.00 WIB**. Sinkronkan latihan sebelum pergantian hari agar terhitung.
- Pilih username dan aktifkan pilihan tampil di leaderboard. Email tidak ditampilkan. Tiga pemain teratas mendapat badge bertanggal; badge dapat ditampilkan kepada lawan pada PvP 1 vs 1.

## Mulai menggunakan

1. Buka situs, pilih hari atau kategori, atur jumlah soal dan timer, lalu mulai latihan.
2. Untuk fitur online, masuk atau buat akun. Siapkan username di halaman Leaderboard jika ingin tampil di peringkat.
3. Untuk bermain bersama, buka PvP dan pilih 1 vs 1 atau **Main ramai-ramai**. Untuk uji coba kelas, mulai dengan beberapa murid sebelum menggunakan kapasitas penuh.

## Publikasi pembaruan di GitHub Pages

Ekstrak ZIP pembaruan, unggah seluruh file di dalamnya ke **root** repository `kanji-recall`, dan ganti file yang sudah ada. Pastikan file baru `categories.js` dan `group.js` ikut terunggah. Commit perubahan, tunggu workflow GitHub Pages selesai, lalu muat ulang situs. Jika tampilan lama masih muncul, coba refresh paksa.

Aplikasi menggunakan konfigurasi Supabase publik bawaan; pengguna tidak perlu memasukkan pengaturan koneksi. Database pada proyek Supabase yang terhubung sudah diperbarui untuk mode online ini. File SQL setup awal, jika ada dalam repository, bukan migrasi lengkap untuk membuat ulang semua fitur terbaru pada proyek Supabase lain.

## Teknologi dan batasan

HTML, CSS, dan JavaScript; autentikasi dan fitur online menggunakan Supabase; hosting menggunakan GitHub Pages. Mode online memerlukan akun dan koneksi internet. Latihan dan leaderboard bukan sistem kompetisi resmi; perlindungan terhadap manipulasi belum lengkap. Statistik lokal dan situs GitHub Pages berada di origin browser yang berbeda, jadi gunakan sinkronisasi akun untuk membawa progres antarperangkat atau dari preview.

## Update log

### Pembaruan terbaru — poin 1 vs 1 dan aturan keluar

- Menyamakan sistem poin dan animasi kura-kura 1 vs 1 dengan mode ramai-ramai; jumlah soal terbatas dan skor akhir menentukan pemenang.
- Pemain yang sengaja keluar kalah, sedangkan koneksi terputus mendapat waktu 30 detik untuk kembali. Jika tersisa satu pemain, pertandingan berakhir dan ia menang.
- Room versi baru terpisah dari room lama: selesaikan pertandingan lama dan perbarui halaman semua pemain sebelum memulai room baru. Simulasi database dan tampilan sudah diuji; uji beberapa pemain nyata sebelum kelas penuh.

### Sebelumnya — duel kura-kura 1 vs 1

- Menambahkan tampilan dua kura-kura untuk duel 1 vs 1, dengan gerakan mengikuti jumlah jawaban benar yang sudah selesai dinilai dan indikator tiga hati.
- Menambahkan pesan penyemangat serta tampilan akhir untuk menang, kalah, atau seri, tanpa mengubah aturan atau penilaian 1 vs 1.
- Tampilan baru perlu diuji bersama pemain sungguhan sebelum dipakai dalam kelas.

### Sebelumnya — balapan kura-kura mode ramai-ramai

- Mengganti mobil dengan kura-kura lucu tampak samping: tiap pemain punya satu kura-kura yang melangkah perlahan setiap jawaban benar, sejauh poin yang didapat. Kura-kura menggerakkan kaki, menoleh, berkedip, dan melompat kecil senang saat maju; pemimpin memakai mahkota.
- Kamera berpusat pada kura-kura pemain sendiri (penonton mengikuti pemimpin), jadi meski tertinggal kura-kuranya tetap terlihat dan bisa disemangati — ada balon kata penyemangat dan hati saat maju. Kura-kura yang menyalip berkomentar "Duluan ya~".
- Lintasan berisi rumput, bunga, jamur, kupu-kupu, awan, dan garis finis berisi salad 🥬. Chip HUD memberi tahu posisi (memimpin / selisih poin dari pemimpin), peta lintasan kecil menampilkan semua kura-kura dan jendela kamera; ketuk peta untuk mengintip lawan, tombol "Kura-kuraku" untuk kembali.
- Notifikasi "Naik posisi", "Disalip", podium 🐢 dan confetti di akhir; mendukung prefers-reduced-motion. File `group-race.js` + `style.css`; aset naik ke v27. Backend tidak berubah.

### Sebelumnya — poin dan leaderboard room

- Mengganti sistem survival mode ramai-ramai dengan jumlah soal terbatas yang diatur host dan poin berdasarkan kecepatan menjawab.
- Menambahkan leaderboard room dan penanda tiga peringkat teratas; skor sama berbagi peringkat. Spectator tetap tersedia.
- Mode 1 vs 1 tidak berubah. Room survival versi lama tidak diteruskan ke mode poin; selesaikan room lama sebelum memperbarui halaman.

### Sebelumnya — navigasi online

- Menyatukan pencarian lawan otomatis, gabung dengan kode, room publik, dan pembuatan room di halaman awal PvP.
- Memisahkan pengaturan room 1 vs 1 dan ramai-ramai setelah memilih jenis room.

### Sebelumnya — mode ramai-ramai

- Menambahkan room publik dan privat, kapasitas hingga 40 pemain dan spectator, tiga hati, eliminasi, serta babak penentuan.
- Menambahkan penanganan timeout, pemutusan koneksi, dan tampilan cara baca setelah soal sebelumnya.
- Memperbaiki navigasi kembali ke room aktif dan memberikan label anonim yang membedakan pemain tanpa profil publik.
- Pengujian simulasi dilakukan; pengujian bersama pengguna sungguhan dan uji beban penuh masih diperlukan. Hasil grup belum terhubung ke leaderboard.

### Sebelumnya — kategori latihan dan PvP

- Menambahkan kategori gabungan kata kerja, sifat-i, dan sifat-na; memperbaiki ikon Beranda.
- Menambahkan pengaturan room privat PvP 1 vs 1, eliminasi tiga kesalahan kumulatif, aturan seri, dan informasi cara baca untuk jawaban salah.
- Menambahkan leaderboard harian, badge, profil username, riwayat PvP, dan tautan PvP dari Beranda.

### Sebelumnya — latihan, pustaka, dan cloud

- Menambahkan materi Day 1–16 dan 18–28, jawaban ketik, pilihan beberapa hari, timer, statistik, dan mastery.
- Menambahkan login email, sinkronisasi progres Supabase, serta pustaka kanji berdasarkan bushu dan bentuk serupa.

### Grup belajar

Masuk akun lalu buka **Grup belajar**. Pengguna dapat membuat grup privat (kode) atau grup publik; kedua jalur tetap membutuhkan persetujuan ketua/admin. Ketua mengubah pengaturan, mengangkat/mencabut admin, atau menghapus grup. Ketua dan admin dapat menyetujui/menolak permintaan serta mengeluarkan anggota biasa; hanya ketua yang dapat mencabut admin. Anggota dapat keluar sendiri. Pemindahan kepemilikan belum tersedia.

Seluruh anggota yang disetujui dapat melihat username dan progres kanji/kosakata anggota lain, termasuk riwayat latihan serta mastery per hari yang sudah tersinkron. Email tidak ditampilkan. Atur username melalui profil Leaderboard; visibilitas grup terpisah dari pilihan tampil di leaderboard. Data offline atau yang belum tersinkron belum terlihat. Penghapusan atau keluar grup tidak menghapus statistik pribadi. Akses divalidasi pada RPC Supabase dan tabel grup tidak dibuka langsung ke browser.


### Mode ujian grup (2026-12)

- **Khusus grup.** Dibuat oleh pemilik room (guru/admin). Peserta masuk memakai kode ujian sebelum ujian dimulai; peserta yang terlambat tidak bisa bergabung.
- **Jadwal.** Ujian dimulai otomatis sesuai jadwal (mode *otomatis*) atau saat guru menekan **Mulai sekarang** (mode *manual*).
- **Nilai 0–100 otomatis.** Nilai = jawaban benar ÷ jumlah soal × 100, dibulatkan ke bilangan bulat.
- **Tanpa animasi.** Layar ujian memakai kunci besar, tanpa kura-kura atau animasi.
- **Informasi sesi.** Setelah selesai ditampilkan jam mulai, jam selesai, waktu ditempuh, jumlah soal, waktu per soal, rata-rata kelas, dan daftar nilai.
- **Ekspor Excel.** Guru dapat mengunduh nilai `.xlsx` (atau CSV bila pustaka Excel gagal dimuat). Nilai tersimpan juga di perangkat untuk diunduh ulang.
- **Backend.** Schema privat `grp_exam.exams` + RPC `kanji_exam_create`, `kanji_exam_join`, `kanji_exam_start`, `kanji_exam_seed`, `kanji_exam_action`, `kanji_exam_state`, `kanji_exam_list` (hanya `authenticated`).

### Ringan & responsif (2026-12)

- **Pemuatan bertahap.** Modul PvP, tanding grup, leaderboard, grup belajar, kosakata, dan ujian dimuat saat pertama dibuka; data kosakata 1.690 kata dan pustaka Excel juga dimuat sesuai kebutuhan.
- **Mode Ringan.** Tombol ⚡ di header mematikan semua animasi dan kura-kura, termasuk di mode tanding grup. Preferensi sistem *reduce motion* juga mematikan animasi.
- **Nama mode.** "Ramai-ramai" sekarang bernama **Tanding grup**.
- **Ringkasan sesi.** Hasil latihan kanji menampilkan jam mulai, jam selesai, waktu ditempuh, jumlah soal, dan pengaturan waktu/materi. Hasil tanding grup menampilkan jam selesai dan waktu ditempuh.
- **Responsif.** Diuji pada 360, 390, 768, 1024, 1280, dan 1440 px; tabel peringkat sekarang menyusut (kolom sesi/soal/skor disembunyikan di layar kecil) sehingga tombol tidak keluar layar.

## Interaksi kuis kanji

- Jawaban benar dideteksi otomatis (±180 ms setelah berhenti mengetik) dan soal lanjut sendiri setelah ±0,9 detik.
- Tombol **Soal berikutnya/Lihat hasil** selalu tampil setelah jawaban dibuka, termasuk saat menjawab salah. Gunakan **Lewati soal** untuk membuka jawaban.
- Di duel 1v1 dan room grup, jawaban benar dikirim otomatis dan tombol **Lewati soal** tersedia.

## Pembaruan 2026-12 (lanjutan)

- **Satu tombol mode ringan.** Tombol animasi & tema terang digabung jadi `⚡ Mode ringan` di header. Saat aktif, tombol berubah warna (hijau tua penuh) dan label menjadi `⚡ Ringan aktif`, kura-kura disembunyikan, dan animasi dimatikan. Pilihan tersimpan di `localStorage['kanji_light']`.
- **Jawaban romaji selalu diterima.** Ketikan seperti `kinyoubi`, `honya`, `genin`, `jiuyokka` dicocokkan lewat `answerMatches()` dan dikirim ke server sebagai kana resmi (`answerForSubmit()`), jadi mode solo, grup, PvP, dan ujian tidak lagi menolak jawaban yang benar.
- **Mode ujian grup diperbaiki.** Server kini mengirim kanji/arti tiap soal, memperbarui `last_seen` peserta, serta menahan input selama hitungan awal 8 detik.
- **Panel admin reset papan peringkat.** Muncul di halaman Peringkat hanya untuk akun di tabel `kanji_pvp.admins`; reset memotong peringkat hari ini (seperti reset 00.00 WIB) sekaligus menonaktifkan semua ruang tanding/ujian/duel yang masih terbuka.

## Mode Belajar — pemanasan sebelum kuis (2026-12)

Tujuan: user tidak langsung "diuji" setelah memilih materi, sehingga tidak cepat lelah atau putus asa.

- **Toggle Kuis / Belajar** di kartu "Atur sesi". Default **Kuis** (perilaku lama tidak berubah). Pilihan disimpan di `localStorage['kanji_session_mode']`.
- **Mode Belajar** (`learn.js`, dimuat malas): kartu kanji besar + 4 pilihan cara baca (kana), sekali sentuh langsung dinilai, tanpa timer dan tanpa nilai. Pengecoh diambil dari data dengan panjang bacaan mirip supaya tidak asal tebak.
- Urutan kartu memakai skor kesulitan: kata yang belum dikenali → sering salah → sudah dikenal, sehingga tiap sesi terasa pas.
- Selesai sesi: "Sudah kenal N kanji", daftar kata yang tadi keliru, tombol **Lanjut kuis**, **Ulangi kartu**, dan **Kembali ke pengaturan**.
- Progres belajar **tidak** masuk leaderboard/statistik sesi (sesuai keputusan). Penanda "pernah dikenali" hanya disimpan lokal (`kanji_learn_seen`), dan `stats.latest` hanya diubah lewat kuis seperti biasa.
- **Banner promosi** `#learnPromo` di beranda: "Mulai belajar ringan" langsung membuka kartu, tombol "Sembunyikan" menyimpan preferensi (`kanji_learn_promo`), dan banner hilang sendiri setelah beberapa kunjungan.
- Durasi sesi mengikuti kecepatan user menekan kartu — tidak ada batas jumlah kartu tetap.

## Telemetri, survey & dasbor insight (2026-12)

Tujuan: pengambilan keputusan berbasis data — fitur mana yang dipakai, berapa lama orang bertahan, dan tombol mana yang tak pernah disentuh.

- **Klien:** `analytics.js` (dimuat terakhir). Mencatat `app_open`, `screen`, `button` (hanya id tombol), `quiz_start`/`quiz_end`, `learn_start`/`learn_finish`, `pvp_open`, `session_end` (durasi aktif & total).
- **Privasi:** tanpa email, tanpa isi jawaban, tanpa teks ketikan. ID perangkat anonim di `localStorage['kanji_device_id']`. Pengaturan **opt-out** ada di menu Akun; bila dimatikan, tidak ada data dikirim (diverifikasi: 0 request).
- **Pengiriman:** batch tiap ~20 detik / 12 event, dan `sendBeacon` saat tab ditutup supaya tidak hilang.
- **Skema:** `analytics.events`, `analytics.feedback`, `analytics.survey_state` (RLS aktif, hanya RPC `security definer` yang menulis). RPC: `kanji_track`, `kanji_feedback_submit`, `kanji_survey_touch`, `kanji_survey_due`, `kanji_analytics_overview`.
- **Survey/rating:** kartu 1–5 bintang + chip alasan + komentar opsional. Muncul otomatis setelah ≥3 sesi, lalu maksimal sekali per 14 hari sejak terakhir ditampilkan atau diisi; juga bisa dibuka manual ("Beri rating aplikasi" di menu Akun).
- **Dasbor:** halaman Peringkat → panel *Insight* (khusus admin): DAU/WAU, durasi aktif rata-rata, sesi selesai, grafik pengguna harian, funnel kuis/belajar, retensi D1/D7, rating rata-rata, dan tombol paling sering dipencet.

## Perbaikan UI banner & tombol header (2026-12)

- **Tombol header seragam:** Mode ringan / Gelap / Akun semuanya **34 px** (desktop) dan **32 px** (≤650 px). "Gelap" kembali memakai teks; di ≤380 px hanya ikon agar tetap ≥32 px. "Mode lokal" disembunyikan ≤900 px dan diganti titik status kecil.
- **Banner promo Belajar:** art 78 px di kiri tanpa ruang kosong, tombol "Mulai belajar ringan" (36 px) dan X untuk menutup. Di ≤380 px judul dikecilkan dan art disembunyikan agar kartu tetap pendek.
- **Banner taman (kura-kura):** kini punya tombol **X di pojok kanan atas** (28 px, area sentuh 44 px). Menekan X menyembunyikan banner **sampai besok** (`localStorage['kanji_garden_closed']` berisi stempel waktu; dicek per tanggal lokal, jadi muncul lagi keesokan harinya).
- **Banner promo Belajar** juga punya X (sebelumnya tombol teks "Sembunyikan", perilaku tetap permanen lewat `kanji_learn_promo`).
- **Pencatatan:** event baru `banner_view` (props `banner`: `garden` | `learn_promo`) saat banner tampil, dan `banner_close` saat X ditekan. Untuk menghitung rasio, bandingkan jumlah event `banner_close` dengan `banner_view` (bukan jumlah perangkat unik) di `analytics.events`:
  ```sql
  select props->>'banner' banner,
         count(*) filter (where name='banner_view')  views,
         count(*) filter (where name='banner_close') closes,
         round(100.0*count(*) filter (where name='banner_close')
               / nullif(count(*) filter (where name='banner_view'),0)) close_pct
  from analytics.events
  where name in ('banner_view','banner_close') and created_at > now() - interval '30 days'
  group by 1;
  ```

### Berkas setup dan audit tombol
`supabase_setup.sql` memuat lima RPC analytics sesuai definisi database aktif. `kanji_analytics_overview` memerlukan tabel `kanji_pvp.admins` dan pengguna admin yang didaftarkan secara terpisah. Jika proyek lama memiliki `kanji_track(jsonb)` ber-RETURN `void`, PostgreSQL tidak mengizinkan penggantian tipe return dengan `CREATE OR REPLACE`; migrasi terencana dan peninjauan dependensi diperlukan. Jangan jalankan DROP secara sembarangan.

Lihat `AUDIT_TOMBOL.md` untuk inventaris statis dan batas pemeriksaannya.

- Funnel Insight **PvP dibuka** menghitung event `pvp_open`, bukan pertandingan yang benar-benar dimulai. Survey yang dibuka sendiri dari menu Akun tetap bisa dibuka kapan saja; batas 14 hari berlaku untuk penawaran otomatis dan menggunakan ID perangkat.

### Uji lanjutan
Pengujian browser lokal mencakup sejumlah alur kuis, belajar, banner, grup tamu, pustaka dan rating dengan server tiruan; tidak menggantikan pengujian login, PvP, grup, dan panel admin menggunakan akun sebenarnya. `supabase_setup.sql` telah diuji dengan PostgreSQL lokal dan simulasi auth; untuk instalasi utuh tetap diperlukan layanan Supabase dan setup PvP/fitur lain yang dijelaskan dalam dokumentasi.

## Listening · Zutto Nihongo
Menu Listening menampilkan satu kartu yang menautkan video pertama dan tombol ke profil TikTok. Video dibuka di TikTok (tab baru); tidak disalin, tidak di-embed, dan tidak ada jaminan jumlah view atau komentar. Video pertama berlabel JLPT N5 sesuai keterangan videonya.

Daftar tidak sinkron otomatis. Untuk menambah kartu video baru, salin kartu di bagian `#listening` pada `index.html`, ubah judul, tautan video dan `id`/`aria-labelledby` secara berpasangan. Setelah menambah file atau mengubah aset, perbarui nomor `?v=` di `index.html` agar cache pengguna ikut diperbarui. Link profil selalu menuju akun TikTok dan dapat menampilkan video baru walau belum dicantumkan di aplikasi.

### Kontrol data penggunaan
Di menu Akun, centang data penggunaan tersedia baik sebelum maupun sesudah masuk. Jika centang dimatikan, event yang masih dalam antrean lokal dibuang dan event analytics baru tidak dikirim; pengaturan tersimpan di browser perangkat tersebut. Permintaan yang sudah terlanjur dikirim sebelum dinonaktifkan tidak dapat ditarik kembali. Ini tidak menghapus data yang sudah ada di server atau pengaturan di perangkat lain.

### Saran keyboard dan riwayat jawaban
Kolom jawaban latihan, ujian, dan pertandingan menggunakan `autocomplete="off"`, `autocorrect="off"`, `autocapitalize="off"`, `spellcheck="false"`, dan nama field yang berubah untuk mengurangi saran riwayat browser. Browser atau keyboard pihak ketiga dapat mengabaikan sebagian pengaturan, terutama saran/konversi IME bahasa Jepang. Pengaturan ini tidak menghapus riwayat yang sudah tersimpan.
