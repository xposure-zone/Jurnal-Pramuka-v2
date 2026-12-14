# Jurnal Pembina Pramuka

PWA: Next.js (App Router), Tailwind CSS, Supabase, Cloudflare Pages.

## 1. Uji lokal (Mode Preview)
Perlu Node.js 20 atau lebih baru. Buka folder ini di VSCode, lalu di terminal:

```bash
npm install
npm run dev
```
Buka http://localhost:3000 dan gunakan tombol Quick Login.
(Manual: admin `admin@preview.local`, pembina `pembina`, password `preview123`.)

- Data preview ada di memori: hilang saat halaman dimuat ulang (F5) atau URL diketik langsung.
  Pindah halaman lewat menu aman. Setelah dimuat ulang, sesi login tetap ada.
- Admin dan pembina berbagi data yang sama selama tab tidak dimuat ulang (keluar lalu masuk dengan peran lain).
- Ceklok preview memakai pilihan simulasi lokasi (di dalam / luar radius).
- File materi hanya bisa dibuka selama tab yang sama masih terbuka.

## 2. Setup Supabase
1. Buat proyek di supabase.com.
2. SQL Editor: tempel seluruh isi `supabase/schema.sql`, lalu Run. Tidak ada data contoh yang dimasukkan.
3. Authentication > Users > Add user (email + password, centang Auto Confirm).
4. Daftarkan akun itu sebagai admin (SQL Editor, ganti email dan nama):
   ```sql
   insert into public.admin (id, nama)
   select id, 'Nama Admin' from auth.users where email = 'admin@sekolahanda.sch.id';
   ```
   Pastikan hasilnya 1 baris. Bila ingin ada SuperAdmin, lihat bagian SuperAdmin di bawah. Disarankan juga mematikan pendaftaran mandiri (Authentication > Sign In / Providers).

## 3. Hubungkan ke database asli
Edit `.env.local`:
```env
NEXT_PUBLIC_IS_PREVIEW=false
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=kunci-anon-anda
```
Hentikan server lalu jalankan lagi `npm run dev`. Jangan pernah memakai kunci `service_role`.

## 4. Urutan pengisian awal (admin)
1. **Pengaturan**: nama sekolah, tahun ajaran, zona waktu, titik lokasi (berdiri di lokasi latihan, klik "Gunakan lokasi saya"), radius.
2. **Data Rombel** > 3. **Data Siswa** > 4. **Data Pembina** > 5. **Jadwal & Libur**.

Tanpa jadwal, pembina tidak melihat rombel apa pun. Untuk mengisi data tanggal lampau, mundurkan "Berlaku mulai" pada jadwal.

## 5. Deploy ke Cloudflare (Pages)
Aplikasi ini diekspor sebagai situs statis (`output: 'export'` di `next.config.mjs`), jadi tidak butuh adapter atau server.
1. `npm run build` untuk memastikan build berhasil. Hasilnya ada di folder `out/`.
2. Push ke GitHub (`.env.local` sudah diabaikan oleh `.gitignore`).
3. Di dashboard Cloudflare: **Workers & Pages > Create > Pages > Connect to Git**, pilih repositori.
4. Pengaturan build: Framework preset **Next.js (Static HTML Export)**, Build command `npm run build`, Build output directory `out`.
5. Environment variables (isi untuk **Production**, karena nilainya ditanam saat build): `NEXT_PUBLIC_IS_PREVIEW=false`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `NODE_VERSION=20`.
6. Deploy. Bila variabel diubah, jalankan ulang build (Retry deployment).
7. Di Supabase, isi **Authentication > URL Configuration > Site URL** dengan alamat Cloudflare Anda (`https://nama.pages.dev` atau domain sendiri).

Alternatif tanpa Git: `npm run build`, lalu `npx wrangler pages deploy out`.
`public/_headers` menambahkan header keamanan dasar. Domain sendiri diatur di tab **Custom domains** proyek Pages.

**Pasang di HP:** buka alamat Cloudflare. Android (Chrome): menu > Tambahkan ke layar utama. iPhone (Safari): Bagikan > Add to Home Screen. Aplikasi memerlukan internet (tidak ada mode offline).

**GPS di HP** hanya berfungsi lewat HTTPS (Cloudflare menyediakannya otomatis) atau `localhost`. Alamat `http://192.168.x.x:3000` akan ditolak browser.

## Impor dan ekspor
| Menu | Impor (.xlsx) | Ekspor |
|---|---|---|
| Data Pembina | akun baru | Excel (tanpa password) |
| Data Rombel | tambah / perbarui | Excel |
| Data Siswa | tambah / perbarui berdasarkan NIS | Excel |
| Rekap Siswa | presensi siswa | Excel, PDF |
| Rekap Pembina, Rekap Jurnal, Riwayat | - | Excel, PDF |

Unduh template dari tombol Impor. Format sel tanggal: `YYYY-MM-DD`, `DD/MM/YYYY`, atau sel bertipe tanggal.

## Keamanan dan batasan
- Role `anon` tidak punya akses ke tabel. Pembina hanya bisa memakai fungsi RPC yang memeriksa token (berlaku 7 hari).
- Password pembina disimpan sebagai hash bcrypt dan tidak bisa dibaca lewat API. 5 kali gagal login mengunci akun 15 menit (orang lain yang tahu username bisa memicu kunci ini).
- Admin harus terdaftar di tabel `admin`.
- Bucket `materi` bersifat publik: siapa pun yang memegang tautan file dapat membukanya. Jangan unggah dokumen rahasia.
- Radius dicek di server, tetapi koordinat GPS berasal dari HP sehingga masih bisa dipalsukan (aplikasi fake GPS).
- Presensi dicatat per jadwal. Bila dua pembina dijadwalkan pada rombel dan hari yang sama, masing-masing punya presensi sendiri dan keduanya terhitung di rekap siswa.
- Siswa, pembina, rombel, atau jadwal yang punya riwayat tidak bisa dihapus: nonaktifkan, atau akhiri jadwalnya.
- Libur yang ditambahkan belakangan mengeluarkan tanggal itu dari perhitungan jurnal.

## Tampilan
- Tema Pramuka: cokelat, krem khaki, emas, dan merah. Warna diatur di `tailwind.config.js`. Warna grafik dan lencana ada di `src/components/Grafik.jsx`, `Dashboard.jsx`, dan `ui.jsx`.
- Font Poppins dimuat dari Google Fonts (bila gagal, dipakai font bawaan perangkat).
- Dashboard: periode 7 hari, 30 hari, atau 12 bulan terakhir. Lencana naik/turun membandingkan dengan periode sebelumnya (pada tampilan Tahunan: rentang sepanjang yang sama, setahun sebelumnya).
- Grafik tren: periode tanpa data tidak diberi titik, dan garis menyambung ke titik data berikutnya.
- Lonceng berisi pengingat yang dihitung saat dibuka, bukan notifikasi push.
- Pada Mode Preview, grafik Mingguan bisa kosong karena data contoh berumur 7 hari atau lebih.

## Tema gelap Pramuka dan Postingan (HP dan tablet)
- Di bawah 1024 px (HP dan tablet) tampil menu bawah melayang dan tema **gelap cokelat Pramuka**. Desktop (1024 px ke atas) tetap terang dengan menu samping.
- Tema mengikuti pengaturan HP. Pembina atau admin bisa mengganti lewat menu **⋮** di pojok kanan atas: **Sistem / Terang / Gelap**. Pilihan tersimpan di perangkat itu saja (localStorage).
- Warna tema ada di `src/app/globals.css` (variabel `--c-*` dan blok `html[data-tema='gelap']`). Ubah di sana untuk mengganti palet.
- Beranda pembina: ringkasan 2x2 (4 kolom di tablet), jadwal hari ini dengan penanda Berlangsung/Berikutnya/Selesai, lalu **Postingan**.
- Materi dari admin tampil sebagai kartu **Postingan**. Ketuk kartu untuk membuka detail layar penuh (deskripsi, file atau tautan, komentar). Materi berumur kurang dari 3 hari bertanda **Baru**. Tidak ada perubahan database untuk fitur ini.
- File: `src/components/Postingan.jsx` (kartu dan detail), `src/components/Tema.jsx` (tombol tema), `BottomNav.jsx`, `Topbar.jsx`.

## Halaman Jurnal pembina
- Panel **Belum isi jurnal** (sesi 60 hari terakhir yang belum dijurnal), filter rombel dan periode, lalu kartu jurnal dengan tag **MT** (materi), **KG** (kegiatan), **KD** (kendala), **TL** (tindak lanjut).
- Chip **Hadir/Sakit/Izin/Alpa** di kartu bisa diketuk untuk melihat nama siswanya (chip 0 tidak bisa diketuk). Komponen: `src/components/ChipKehadiran.jsx`.
- Tombol **+** atau **Isi ›** membuka formulir layar penuh. Jurnal hanya bisa diubah, tidak ada hapus. Tidak ada perubahan database.

## SuperAdmin (penyedia aplikasi)
SuperAdmin adalah satu akun khusus untuk penyedia aplikasi. Ia masuk lewat halaman login yang sama (pakai email) dan diarahkan ke menu SuperAdmin. Admin sekolah tidak bisa melihat atau mengubah akun ini (dijaga RLS di database, bukan hanya disembunyikan).

**Menu SuperAdmin:** Akun Admin (tambah, nonaktifkan/aktifkan, reset password), Pengaturan Sistem (mode pemeliharaan, batas salah login dan lama kunci), Backup & Ekspor (Excel/JSON seluruh data), Log Audit (ekspor Excel). SuperAdmin juga bisa membuka semua menu admin.

**Pemasangan (sekali saja), setelah menjalankan ulang `supabase/schema.sql`:**
1. Buat akun di Authentication > Users > Add user (Auto Confirm), lalu daftarkan sebagai SuperAdmin di SQL Editor (hanya boleh satu):
   ```sql
   insert into public.admin (id, nama, email, peran)
   select id, 'Nama Anda', email, 'superadmin' from auth.users where email = 'anda@email.com';
   ```
2. Deploy Edge Function (diperlukan agar SuperAdmin bisa membuat akun admin dari aplikasi, karena itu butuh kunci service role yang tidak boleh ada di browser). Pasang Supabase CLI, lalu di folder proyek:
   ```bash
   supabase login
   supabase link --project-ref ID-PROYEK-ANDA
   supabase functions deploy kelola-admin --no-verify-jwt
   ```
   Kunci service role disediakan Supabase ke fungsi secara otomatis; Anda tidak perlu menyalinnya ke mana pun. Fungsi memeriksa sendiri bahwa pemanggilnya SuperAdmin. Deploy ulang hanya bila file `supabase/functions/kelola-admin/index.ts` berubah.
3. Setelah itu seluruh pengelolaan admin dilakukan dari aplikasi tanpa membuka dashboard Supabase.

**Catatan:**
- Admin yang dibuat atau di-reset SuperAdmin diminta mengganti password sementara saat masuk.
- Admin yang dinonaktifkan tidak bisa masuk dan tokennya tidak bisa diperbarui.
- Mode pemeliharaan memblokir admin sekolah dan pembina di sisi database; SuperAdmin tetap bisa masuk.
- Tindakan SuperAdmin tercatat di log audit dengan penanda SuperAdmin.
- Admin lama yang dibuat sebelum v11 otomatis berstatus aktif; kolom emailnya kosong (tidak mengganggu login).
- Backup Excel/JSON tidak mencakup file materi di Storage.

## Keamanan dan log audit
**Setelah memperbarui file, jalankan ulang seluruh `supabase/schema.sql` di SQL Editor** (aman diulang, data tidak berubah).
- **Log Aktivitas** (menu admin): mencatat siapa, kapan, apa yang berubah (nilai lama dan baru) pada pembina, rombel, siswa, jadwal, libur, absen, jurnal, materi, komentar, dan pengaturan. Log hanya bisa ditambah. Tidak bisa diubah atau dihapus lewat aplikasi, bahkan oleh admin. Hash password dan hitungan gagal login tidak dicatat. Log disimpan selamanya.
- Login pembina: pesan gagal selalu sama dan waktu responsnya disamakan, sehingga username tidak bisa ditebak. Akun dikunci 15 menit setelah 5 kali salah.
- Batas panjang teks di database (jurnal 5000 karakter, keterangan 500, dan seterusnya) serta maksimal 500 siswa per simpan absen. Data lama yang melebihi batas tetap ada, tetapi harus dipersingkat bila ingin diubah.
- Fungsi `is_admin` dan trigger tidak lagi bisa dipanggil tanpa login.

**Pengaturan Supabase yang perlu Anda lakukan sendiri (tidak bisa lewat kode):**
1. Authentication > Providers > Email: matikan **Allow new users to sign up**. Buat akun admin lewat Users > Add user.
2. Aktifkan **Leaked password protection** bila tersedia di paket Anda.
3. Jangan pernah menaruh `service_role key` di kode atau di variabel `NEXT_PUBLIC_*` (Edge Function SuperAdmin mendapatkannya otomatis di sisi server).
4. Log audit ikut dalam backup database (tabel `audit_log`).

## Layar pembuka dan login
- Alur: layar pembuka (2,8 detik, bisa diketuk untuk melewati) > Selamat Datang > Masuk. Pengguna yang sudah login langsung ke dashboard setelah layar pembuka.
- Satu form untuk semua: isian yang memuat `@` diperlakukan sebagai email admin, selain itu username pembina. Karena itu username pembina tidak boleh memuat `@` atau spasi (diperiksa di aplikasi).
- Bila ada username lama yang memuat `@`, ubah lewat menu Data Pembina.
- Tidak ada pendaftaran mandiri, login Google, atau Facebook.
- Android menampilkan layar pembuka bawaan (dari `manifest.json`) sebelum animasi dan itu tidak bisa dianimasikan. Karena itu ikon `public/ikon-putih-*.png` dibuat sama dengan bingkai pertama animasi: tenda di latar putih. Ukurannya bisa sedikit berbeda antarperangkat.
- Bila ikon atau manifest diubah, hapus aplikasi di HP lalu pasang lagi.

## Aturan ceklok sesuai jadwal
- Ceklok hanya pada hari ada jadwal pembina (masih berlaku dan bukan hari libur). Waktu diambil dari server.
- Datang: dari (jam mulai - 30 menit) sampai jam selesai. Pulang: dari jam selesai sampai 120 menit sesudahnya. Ketiga batas bisa diubah di Pengaturan.
- Beberapa jadwal sehari: tetap satu ceklok datang dan satu pulang. Datang boleh pada jendela jadwal mana pun; pulang mengikuti jadwal yang selesai paling akhir.
- Jendela waktu tidak melewati tengah malam.
- Izin/sakit hanya untuk tanggal yang ada jadwal. Koreksi oleh admin di Rekap Pembina tidak dibatasi.
- Upgrade dari versi lama: jalankan ulang seluruh `supabase/schema.sql` SEBELUM deploy kode baru (data tidak dihapus).
