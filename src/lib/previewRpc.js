// Tiruan fungsi database pembina untuk Mode Preview (aturan sama dengan schema.sql).
import { mem, memInsert, memRemove, memUpdate, memUpsert } from './previewStore';
import { hariIni, hariKe, jarakMeter } from './utils';
import { jadwalBerlaku, isLibur } from './rekap';
import { statusCeklok, keMenit } from './jendela';
import { jamSekarang } from './utils';

// Khusus preview: jam tiruan (menit sejak 00:00) agar ceklok bisa dicoba kapan saja
let menitSimulasi = null;
export function setSimulasiMenit(m) { menitSimulasi = m; }
export function lokasiSimulasi(mode) {
  const g = mem.pengaturan[0];

  if (g.latitude == null || g.longitude == null) {
    gagal('Admin belum mengatur titik lokasi');
  }

  return {
    lat: g.latitude + (mode === 'dalam' ? 0 : 0.02),
    lng: g.longitude,
    akurasi: 10,
  };
}

const gagal = (m) => { throw new Error(m); };

function sesi(token) {
  const id = String(token || '').replace('preview-', '');
  const p = mem.pembina.find((x) => x.id === id && x.aktif);
  return p || gagal('SESI_BERAKHIR');
}
function pertemuanUntuk(pid, jadwalId, tanggal) {
  const j = mem.jadwal.find((x) => x.id === jadwalId && x.pembina_id === pid) || gagal('Jadwal tidak ditemukan untuk akun ini');
  if (tanggal > hariIni(mem.pengaturan[0].zona_waktu)) gagal('Tanggal belum tiba');
  if (isLibur(mem.libur, tanggal, j.rombel_id)) gagal('Tanggal ini ditandai libur');
  if (j.hari !== hariKe(tanggal) || !jadwalBerlaku(j, tanggal, mem.libur)) gagal('Tanggal tidak sesuai jadwal');
  const ada = mem.pertemuan.find((x) => x.jadwal_id === j.id && x.tanggal === tanggal);
  if (ada && ada.pembina_id !== pid) gagal('Pertemuan ini tercatat atas pembina lain');
  return ada || memInsert('pertemuan', { jadwal_id: j.id, rombel_id: j.rombel_id, pembina_id: pid, tanggal });
}

const fungsi = {
  pembina_login({ p_username, p_password }) {
    const p = mem.pembina.find((x) => x.username === p_username.trim().toLowerCase() && x.password === p_password && x.aktif);
    return p ? { ok: true, token: `preview-${p.id}`, id: p.id, nama: p.nama } : { ok: false, pesan: 'Username atau password salah' };
  },
  pembina_logout() { return null; },
  pembina_data({ p_token }) {
    const me = sesi(p_token);
    const jadwal = mem.jadwal.filter((j) => j.pembina_id === me.id);
    const pertemuan = mem.pertemuan.filter((p) => p.pembina_id === me.id);
    const pids = new Set(pertemuan.map((p) => p.id));
    const today = hariIni(mem.pengaturan[0].zona_waktu);
    const absenSiswa = mem.absen_siswa.filter((a) => pids.has(a.pertemuan_id));
    const aktif = new Set(jadwal.filter((j) => !j.berlaku_sampai || j.berlaku_sampai >= today).map((j) => j.rombel_id));
    const lama = new Set(absenSiswa.map((a) => a.siswa_id));
    const rids = new Set([...jadwal, ...pertemuan].map((x) => x.rombel_id));
    return structuredClone({
      profil: { id: me.id, nama: me.nama, username: me.username, no_hp: me.no_hp },
      pengaturan: {
        zona_waktu: mem.pengaturan[0].zona_waktu,
        radius_meter: mem.pengaturan[0].radius_meter,
        ceklok_buka_menit: mem.pengaturan[0].ceklok_buka_menit,
        ceklok_pulang_awal_menit: mem.pengaturan[0].ceklok_pulang_awal_menit,
        ceklok_batas_pulang_menit: mem.pengaturan[0].ceklok_batas_pulang_menit,
        lokasi_diatur:
          mem.pengaturan[0].latitude != null &&
          mem.pengaturan[0].longitude != null,
      },  
      rombel: mem.rombel.filter((r) => rids.has(r.id)),
      siswa: mem.siswa.filter((s) => aktif.has(s.rombel_id) || lama.has(s.id)).sort((a, b) => a.nama.localeCompare(b.nama)),
      libur: mem.libur,
      absen_pembina: mem.absen_pembina.filter((a) => a.pembina_id === me.id).sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
      pertemuan: [...pertemuan].sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
      absen_siswa: absenSiswa,
      jurnal: mem.jurnal.filter((j) => pids.has(j.pertemuan_id)),
    });
  },
  pembina_ceklok({ p_token, p_jenis, p_lat, p_lng, p_akurasi }) {
    const me = sesi(p_token);
    const g = mem.pengaturan[0];
    const menit = menitSimulasi ?? keMenit(jamSekarang(g.zona_waktu));
    const w = statusCeklok({ jadwal: mem.jadwal.filter((j) => j.pembina_id === me.id), libur: mem.libur, pengaturan: g }, hariIni(g.zona_waktu), menit);
    if (!w.jadwal.length) gagal('Tidak ada jadwal latihan untuk Anda hari ini');
    if (p_jenis === 'datang' && !w.datang.boleh) gagal(`Di luar jam ceklok datang. Hari ini dibuka pukul ${w.datang.teks}`);
    if (p_jenis === 'pulang' && !w.pulang.boleh) gagal(`Ceklok pulang hanya pukul ${w.pulang.teks}`);
    if (g.latitude == null || g.longitude == null) gagal('Admin belum mengatur titik lokasi');
    if (p_akurasi > Math.max(g.radius_meter, 100)) gagal('Akurasi GPS kurang baik. Pindah ke area terbuka lalu coba lagi.');
    const jarak = Math.round(jarakMeter(g.latitude, g.longitude, p_lat, p_lng));
    if (jarak > g.radius_meter) gagal(`Di luar radius: jarak Anda ${jarak} m, batas ${g.radius_meter} m`);
    const tanggal = hariIni(g.zona_waktu);
    const a = mem.absen_pembina.find((x) => x.pembina_id === me.id && x.tanggal === tanggal);
    const now = new Date().toISOString();
    if (p_jenis === 'datang') {
      if (a) gagal('Kehadiran hari ini sudah tercatat');
      memInsert('absen_pembina', { pembina_id: me.id, tanggal, jam_datang: now, jam_pulang: null, status: 'hadir', lat_datang: p_lat, lng_datang: p_lng, jarak_meter: jarak });
    } else {
      if (!a?.jam_datang) gagal('Belum ceklok datang');
      if (a.jam_pulang) gagal('Sudah ceklok pulang');
      memUpdate('absen_pembina', a.id, { jam_pulang: now, lat_pulang: p_lat, lng_pulang: p_lng });
    }
  },
  pembina_izin({ p_token, p_tanggal, p_status, p_keterangan }) {
    const me = sesi(p_token);
    if (p_tanggal < hariIni(mem.pengaturan[0].zona_waktu)) gagal('Tanggal tidak boleh sebelum hari ini');
    if (!p_keterangan.trim()) gagal('Keterangan wajib diisi');
    if (!mem.jadwal.some((j) => j.pembina_id === me.id && jadwalBerlaku(j, p_tanggal, mem.libur))) gagal('Tidak ada jadwal latihan untuk Anda pada tanggal itu');
    if (mem.absen_pembina.some((a) => a.pembina_id === me.id && a.tanggal === p_tanggal)) gagal('Sudah ada catatan kehadiran pada tanggal itu');
    memInsert('absen_pembina', { pembina_id: me.id, tanggal: p_tanggal, status: p_status, keterangan: p_keterangan.trim(), jam_datang: null, jam_pulang: null });
  },
  pembina_simpan_absen({ p_token, p_jadwal, p_tanggal, p_data }) {
    const pt = pertemuanUntuk(sesi(p_token).id, p_jadwal, p_tanggal);
    memUpsert('absen_siswa', p_data.map((d) => ({ pertemuan_id: pt.id, siswa_id: d.siswa_id, status: d.status, keterangan: d.keterangan || null })), 'pertemuan_id,siswa_id');
  },
  pembina_simpan_jurnal({ p_token, p_jadwal, p_tanggal, p_materi, p_kegiatan, p_kendala, p_tindak }) {
    const me = sesi(p_token);
    if (!p_materi.trim() || !p_kegiatan.trim()) gagal('Materi latihan dan kegiatan wajib diisi');
    const pt = pertemuanUntuk(me.id, p_jadwal, p_tanggal);
    memUpsert('jurnal', [{ pertemuan_id: pt.id, materi_latihan: p_materi.trim(), kegiatan: p_kegiatan.trim(), kendala: p_kendala, tindak_lanjut: p_tindak }], 'pertemuan_id');
  },
  pembina_materi({ p_token }) {
    const me = sesi(p_token);
    const nama = (t, id) => mem[t].find((x) => x.id === id)?.nama;
    return {
      materi: [...mem.materi].sort((a, b) => b.dibuat_pada.localeCompare(a.dibuat_pada)),
      komentar: mem.komentar_materi.map((k) => ({
        ...k, penulis: k.admin_id ? nama('admin', k.admin_id) : nama('pembina', k.pembina_id),
        dari_admin: !!k.admin_id, milik_saya: k.pembina_id === me.id,
      })),
    };
  },
  pembina_komentar({ p_token, p_materi, p_parent, p_isi }) {
    const me = sesi(p_token);
    if (!p_isi.trim()) gagal('Komentar kosong');
    memInsert('komentar_materi', { materi_id: p_materi, pembina_id: me.id, admin_id: null, parent_id: p_parent, isi: p_isi.trim() });
  },
  pembina_hapus_komentar({ p_token, p_id }) {
    const me = sesi(p_token);
    if (mem.komentar_materi.some((k) => k.id === p_id && k.pembina_id === me.id)) memRemove('komentar_materi', p_id);
  },
  pembina_ganti_password({ p_token, p_lama, p_baru }) {
    const me = sesi(p_token);
    if (p_baru.length < 8) gagal('Password baru minimal 8 karakter');
    if (me.password !== p_lama) gagal('Password lama salah');
    me.password = p_baru;
  },
};

export function previewRpc(fn, params) {
  return fungsi[fn](params);
}
