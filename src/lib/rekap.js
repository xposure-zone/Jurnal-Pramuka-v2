import { STATUS, hariKe, tambahHari, hariIni, jamSekarang } from './utils';

export const persen = (a, b) => (b ? Math.round((a / b) * 100) : 0);

export function isLibur(libur, tanggal, rombelId) {
  return libur.some((l) => l.tanggal === tanggal && (!l.rombel_id || l.rombel_id === rombelId));
}

export function jadwalBerlaku(j, tanggal, libur) {
  return j.hari === hariKe(tanggal) && tanggal >= j.berlaku_mulai
    && (!j.berlaku_sampai || tanggal <= j.berlaku_sampai) && !isLibur(libur, tanggal, j.rombel_id);
}

// Daftar pertemuan yang seharusnya sudah terlaksana pada rentang tanggal.
// Hari ini baru dihitung setelah jam latihan selesai.
export function sesiTerjadwal(jadwal, libur, dari, sampai, zona) {
  const now = hariIni(zona);
  const jam = jamSekarang(zona);
  const akhir = sampai < now ? sampai : now;
  const hasil = [];
  for (let t = dari, i = 0; t <= akhir && i < 1100; t = tambahHari(t, 1), i++) {
    for (const j of jadwal) {
      if (!jadwalBerlaku(j, t, libur)) continue;
      if (t === now && jam < j.jam_selesai.slice(0, 5)) continue;
      hasil.push({ tanggal: t, jadwal: j });
    }
  }
  return hasil;
}

export function statusJurnal(jadwal, libur, pertemuan, jurnal, dari, sampai, zona) {
  const terisi = new Set(jurnal.map((j) => j.pertemuan_id));
  return sesiTerjadwal(jadwal, libur, dari, sampai, zona).map((s) => {
    const p = pertemuan.find((x) => x.jadwal_id === s.jadwal.id && x.tanggal === s.tanggal);
    return { ...s, pertemuan: p || null, terisi: !!p && terisi.has(p.id) };
  });
}

export function rekapPembina(pembina, absen, jadwal, libur, dari, sampai, zona) {
  const sesi = sesiTerjadwal(jadwal, libur, dari, sampai, zona);
  return pembina.map((p) => {
    const milik = absen.filter((a) => a.pembina_id === p.id && a.tanggal >= dari && a.tanggal <= sampai);
    const hitung = Object.fromEntries(STATUS.map((s) => [s, milik.filter((a) => a.status === s).length]));
    const tercatat = new Set(milik.map((a) => a.tanggal));
    const kosong = new Set(sesi.filter((s) => s.jadwal.pembina_id === p.id && !tercatat.has(s.tanggal)).map((s) => s.tanggal)).size;
    return { id: p.id, nama: p.nama, ...hitung, tanpaKeterangan: kosong, persen: persen(hitung.hadir, milik.length + kosong) };
  });
}

export function rekapSiswa(siswa, absenSiswa, pertemuan, rombelId, dari, sampai) {
  const ids = new Set(pertemuan.filter((p) => p.rombel_id === rombelId && p.tanggal >= dari && p.tanggal <= sampai).map((p) => p.id));
  const data = absenSiswa.filter((a) => ids.has(a.pertemuan_id));
  const anggota = new Set(data.map((a) => a.siswa_id));
  return siswa
    .filter((s) => anggota.has(s.id) || (s.rombel_id === rombelId && s.aktif))
    .map((s) => {
      const milik = data.filter((a) => a.siswa_id === s.id);
      const hitung = Object.fromEntries(STATUS.map((st) => [st, milik.filter((a) => a.status === st).length]));
      return { id: s.id, nis: s.nis, nama: s.nama, ...hitung, total: milik.length, persen: persen(hitung.hadir, milik.length) };
    })
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
}
