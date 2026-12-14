// Data contoh minimal. HANYA dimuat saat NEXT_PUBLIC_IS_PREVIEW=true.
import { hariIni, hariKe, tambahHari } from './utils';

const t = hariIni();
const lalu = tambahHari(t, -7);

export const mockData = {
  admin: [
    { id: 'adm1', nama: 'Admin Contoh', email: 'admin@preview.local', password: 'preview123', peran: 'admin', aktif: true },
    { id: 'sa1', nama: 'Super Admin', email: 'super@preview.local', password: 'preview123', peran: 'superadmin', aktif: true },
  ],
  pengaturan_sistem: [{ id: 1, pemeliharaan: false, pesan_pemeliharaan: 'Aplikasi sedang dalam pemeliharaan. Silakan coba lagi nanti.', maks_gagal_login: 5, menit_kunci: 15 }],
  pembina: [{ id: 'pb1', username: 'pembina', password: 'preview123', nama: 'Kak Contoh', no_hp: '', aktif: true, dibuat_pada: `${lalu}T00:00:00Z` }],
  rombel: [{ id: 'rb1', nama: 'VII-A', tingkat: 'VII', tahun_ajaran: '2026/2027', aktif: true }],
  siswa: [
    { id: 's1', nis: '1001', nama: 'Siswa Satu', jenis_kelamin: 'L', rombel_id: 'rb1', aktif: true },
    { id: 's2', nis: '1002', nama: 'Siswa Dua', jenis_kelamin: 'P', rombel_id: 'rb1', aktif: true },
  ],
  jadwal: [{ id: 'jd1', pembina_id: 'pb1', rombel_id: 'rb1', hari: hariKe(t), jam_mulai: '14:00', jam_selesai: '16:00', berlaku_mulai: lalu, berlaku_sampai: null }],
  libur: [],
  absen_pembina: [{ id: 'ap1', pembina_id: 'pb1', tanggal: lalu, jam_datang: `${lalu}T06:55:00Z`, jam_pulang: `${lalu}T09:05:00Z`, status: 'hadir', jarak_meter: 12, keterangan: null }],
  pertemuan: [{ id: 'pt1', jadwal_id: 'jd1', rombel_id: 'rb1', pembina_id: 'pb1', tanggal: lalu }],
  absen_siswa: [
    { id: 'as1', pertemuan_id: 'pt1', siswa_id: 's1', status: 'hadir', keterangan: null },
    { id: 'as2', pertemuan_id: 'pt1', siswa_id: 's2', status: 'izin', keterangan: 'Acara keluarga' },
  ],
  jurnal: [{ id: 'jr1', pertemuan_id: 'pt1', materi_latihan: 'Simpul dasar', kegiatan: 'Praktik simpul mati dan simpul pangkal.', kendala: '', tindak_lanjut: '' }],
  materi: [{ id: 'mt1', judul: 'Panduan latihan mingguan', deskripsi: 'Contoh materi dari admin.', tautan: 'https://www.youtube.com/', file_path: null, file_nama: null, admin_id: 'adm1', dibuat_pada: `${lalu}T02:00:00Z` }],
  audit_log: [
    { id: 3, waktu: `${lalu}T09:10:00Z`, aktor_tipe: 'pembina', aktor_id: 'pb1', aktor_nama: 'Kak Contoh', tabel: 'jurnal', aksi: 'INSERT', baris_id: 'jr1', konteks: `VII-A • ${lalu}`, lama: null, baru: { materi_latihan: 'Simpul dasar', kegiatan: 'Praktik simpul mati dan simpul pangkal.' } },
    { id: 2, waktu: `${lalu}T09:05:00Z`, aktor_tipe: 'pembina', aktor_id: 'pb1', aktor_nama: 'Kak Contoh', tabel: 'absen_siswa', aksi: 'INSERT', baris_id: 'as2', konteks: `Siswa Dua • ${lalu}`, lama: null, baru: { status: 'izin', keterangan: 'Acara keluarga' } },
    { id: 1, waktu: `${lalu}T02:00:00Z`, aktor_tipe: 'admin', aktor_id: 'adm1', aktor_nama: 'Admin Contoh', tabel: 'siswa', aksi: 'UPDATE', baris_id: 's2', konteks: 'Siswa Dua', lama: { nama: 'Siswa Dua', aktif: true }, baru: { nama: 'Siswa Dua', aktif: true, nis: '1002' } },
  ],
  komentar_materi: [{ id: 'km1', materi_id: 'mt1', pembina_id: 'pb1', admin_id: null, parent_id: null, isi: 'Terima kasih, Kak.', dibuat_pada: `${lalu}T03:00:00Z` }],
  pengaturan: [{ id: 1, nama_sekolah: '', latitude: -6.2, longitude: 106.816666, radius_meter: 100, ceklok_buka_menit: 30, ceklok_pulang_awal_menit: 0, ceklok_batas_pulang_menit: 120, tahun_ajaran: '2026/2027', zona_waktu: 'Asia/Jakarta' }],
};
