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

### Pustaka kanji

Cari kanji, kosakata, atau arti, filter berdasarkan hari, dan jelajahi berdasarkan bushu atau bentuk yang mirip. Buka karakter untuk melihat contoh kosakatanya.

### Online: PvP 1 vs 1

- Buat room berkode untuk teman atau cari lawan otomatis. Soal dan timer sama bagi kedua pemain.
- Host room privat dapat memilih hari, jumlah soal, dan waktu per soal. Pencarian otomatis menggunakan pengaturan standar aplikasi.
- Tiga kesalahan atau timeout yang terkumpul selama pertandingan menyebabkan gugur. Jika kedua pemain mencapai kesalahan ketiga pada soal yang sama, hasilnya seri.
- Jika soal habis sebelum ada yang gugur, skor dan waktu jawaban benar digunakan untuk menentukan hasil. Jawaban salah menampilkan cara baca yang benar. Riwayat pertandingan tersedia pada halaman PvP.

### Online: main ramai-ramai

Di halaman **PvP**, pilih **Buat room → Ramai-ramai**. Host memilih hari, waktu per soal, dan room publik atau privat. Bagikan kode room atau gunakan daftar room publik. Halaman PvP juga menyediakan pencarian otomatis 1 vs 1 dan kolom kode untuk kedua jenis room.

- Minimal 2 dan maksimal **40 pemain**, serta maksimal 40 spectator tambahan. Pengunjung berkode dapat memilih masuk sebagai pemain atau spectator; room publik yang sudah bermain dapat ditonton.
- Semua pemain aktif mendapat soal yang sama. Setiap pemain memiliki tiga hati; jawaban salah atau timeout mengurangi satu hati. Pemain yang gugur otomatis menjadi spectator.
- Pertandingan berlanjut sampai satu pemain bertahan. Jika semua pemain tersisa gugur pada soal yang sama, mereka kembali dengan satu hati untuk babak penentuan. Setelah seluruh bank soal terpilih digunakan, soal diacak ulang dan permainan berlanjut.
- Meninggalkan pertandingan tidak menghentikan waktu; soal yang terlewat dihitung salah. Jika semua pemain aktif terputus selama lima menit, room ditutup ketika diperiksa kembali.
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

### Pembaruan terbaru — navigasi online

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
