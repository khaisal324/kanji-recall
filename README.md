# Kanji Recall — GitHub Pages

## Publikasikan

1. Buat repository baru di GitHub, misalnya `kanji-recall`.
2. Ekstrak ZIP dan unggah **isi** folder (termasuk folder tersembunyi `.github`) ke root repository, bukan folder ZIP-nya. Pastikan `index.html` berada di root dan branch bernama `main`.
3. Pada repository, buka **Settings → Pages → Build and deployment → Source**, pilih **GitHub Actions**.
4. Buka tab **Actions**, jalankan workflow **Deploy GitHub Pages** lewat **Run workflow** jika belum berjalan otomatis, lalu tunggu sampai sukses.
5. URL tersedia di **Settings → Pages**; biasanya `https://USERNAME.github.io/kanji-recall/` (USERNAME dan nama repo sesuai milikmu).

GitHub Pages bersifat publik. Jangan unggah password, Supabase secret key, atau service_role key. Proyek ini menggunakan aset statis dan pustaka Supabase dari CDN; fitur login memerlukan internet dan konfigurasi tambahan sesuai `PANDUAN_SUPABASE.md`.

Statistik lokal browser pada preview Arena tidak otomatis berpindah ke domain GitHub Pages. Sebelum pindah, jika ingin membawa statistik lama, sinkronkan terlebih dahulu ke akun Supabase dari preview, kemudian masuk dengan akun yang sama di situs GitHub Pages. URL/key Supabase perlu diatur di setiap browser. Tambahkan URL situs GitHub Pages di Supabase Authentication → URL Configuration untuk konfirmasi email.

Authored by: Khaisal324
