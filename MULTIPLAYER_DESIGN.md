# Rencana mode online ramai-ramai

Status: rancangan, belum diimplementasikan. Jangan jalankan perubahan produksi sebelum implementasi dan pengujian selesai.

## Persyaratan yang dikonfirmasi
- Room maksimal 40 pemain; host membuat room publik atau privat, pemain bisa masuk lewat daftar publik atau kode.
- Semua pemain aktif mendapat soal yang sama dan timer yang sama; tiga hati, satu hati hilang setiap jawaban salah atau waktu habis. Pemain tanpa hati menjadi spectator otomatis.
- Pengguna lain juga dapat bergabung sebagai spectator, termasuk ketika pertandingan sudah dimulai. Spectator tidak dapat menjawab.
- Jika semua pemain tersisa kehilangan hati terakhir pada ronde yang sama, mereka semua kembali dengan satu hati untuk ronde penentuan; ulangi jika diperlukan.
- Jika soal yang disiapkan habis saat masih ada lebih dari satu pemain, lanjutkan soal tambahan hingga ada satu pemenang. Bank soal boleh diacak ulang jika habis.

## Hal teknis yang perlu dikerjakan
- Implementasi mode terpisah dari PvP 1v1 agar room dan fungsi lama tidak terganggu. Server menangani otorisasi, batas 40, penilaian, timer, transisi ronde dan pemenang secara atomik; jangan mengandalkan jam atau nilai dari klien.
- Definisikan batas spectator, kebijakan meninggalkan room, host terputus, kedaluwarsa room dan perilaku penyambungan ulang; jangan menampilkan jawaban sebelum ronde berakhir kepada spectator maupun pemain.
- Kunci room secara transaksional saat bergabung/menjawab/menutup ronde agar permintaan 40 pemain tidak saling menimpa. Submission idempotent. Pastikan timeout dihitung salah sekali saja; hentikan pemain gugur mengirim jawaban.
- Tetapkan mekanisme progres pertandingan saat tidak ada klien yang melakukan polling; cegah room publik usang. Pertimbangkan beban hingga 40 pemain dan spectator, jangan hanya menyalin polling PvP 600 ms tanpa uji beban.
- Buat antarmuka sesuai desain aplikasi: pembuatan room dan materi, daftar room publik, kode, lobi, daftar pemain dan hati, jawaban, penonton, hasil, keluar/sambung ulang.
- Periksa integrasi leaderboard harian dan badge secara eksplisit tanpa mengubah atau menggandakan hasil 1v1. Uji akses lintas pengguna, privasi room privat, eliminasi bersamaan dan babak penentuan, timeout, 40 pemain bersamaan, kehilangan koneksi dan ujung bank soal.

## Tahap server (draft)
`multiplayer-dev/server.sql` menyusun tabel terisolasi dan prototipe transisi ronde dengan penguncian room, timeout, dan babak penentuan. File ini belum aman diterapkan: seluruh RPC, pengujian transaksi, kebijakan lifecycle serta antarmuka masih diperlukan. Tidak ada perubahan database produksi yang dilakukan.

## Implementasi preview
Migrasi `group_multiplayer_engine` dan `group_submit_recheck` telah diterapkan di Supabase. `group.js` menyediakan alur room, daftar publik, soal, eliminasi dan spectator. Uji transaksi rollback memeriksa batas 40, penolakan spectator, jawaban benar, timeout, privasi dan pemenang; simulasi UI memakai mock. Pengujian pengguna sesungguhnya serta uji beban dan integrasi leaderboard grup belum dilakukan. File server.sql di folder dev adalah draft lama, bukan sumber migrasi yang diterapkan.
