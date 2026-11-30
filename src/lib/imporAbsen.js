// Impor presensi siswa dari Excel
import { db } from './db';
import { STATUS, hariKe, petakan } from './utils';
import { jadwalBerlaku } from './rekap';

export const KOLOM_ABSEN = [
  { key: 'nis', label: 'NIS', teks: true }, { key: 'tanggal', label: 'Tanggal' },
  { key: 'status', label: 'Status' }, { key: 'keterangan', label: 'Keterangan', opsional: true },
];

export function bacaTanggal(v) {
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  let [y, b, h] = m ? [m[1], m[2], m[3]] : [];
  if (!m) {
    m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(v);
    if (!m) return null;
    [y, b, h] = [m[3], m[2].padStart(2, '0'), m[1].padStart(2, '0')];
  }
  const iso = `${y}-${b}-${h}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso ? iso : null;
}

export function validasiAbsen(data, siswa, today) {
  const perNis = petakan(siswa, 'nis');
  const ada = new Set();
  return data.map((r) => {
    const s = perNis.get(r.nis);
    const tanggal = bacaTanggal(r.tanggal);
    const status = r.status.toLowerCase();
    let e = '';
    if (!s) e = 'NIS tidak ditemukan';
    else if (!tanggal) e = 'Tanggal harus YYYY-MM-DD atau DD/MM/YYYY';
    else if (tanggal > today) e = 'Tanggal belum tiba';
    else if (!STATUS.includes(status)) e = 'Status harus hadir, izin, sakit, atau alpa';
    else if (ada.has(`${r.nis}|${tanggal}`)) e = 'Baris ganda';
    ada.add(`${r.nis}|${tanggal}`);
    return { ...r, __error: e, __data: e ? null : { siswa: s, tanggal, status, keterangan: r.keterangan || null } };
  });
}

export async function simpanAbsen(items, jadwal, libur) {
  const tanggal = items.map((i) => i.tanggal).sort();
  const pertemuan = await db.list('pertemuan', { filters: [['gte', 'tanggal', tanggal[0]], ['lte', 'tanggal', tanggal[tanggal.length - 1]]] });
  const absen = await db.listIn('absen_siswa', 'pertemuan_id', pertemuan.map((p) => p.id));
  const hasil = [];
  for (const it of items) {
    // Utamakan pertemuan yang sudah memuat siswa ini (juga bila siswa sudah pindah rombel)
    const hari = pertemuan.filter((p) => p.tanggal === it.tanggal);
    let p = hari.find((x) => absen.some((a) => a.pertemuan_id === x.id && a.siswa_id === it.siswa.id))
      || hari.find((x) => x.rombel_id === it.siswa.rombel_id);
    if (!p) {
      const j = jadwal.find((x) => x.rombel_id === it.siswa.rombel_id && x.hari === hariKe(it.tanggal) && jadwalBerlaku(x, it.tanggal, libur));
      p = await db.insert('pertemuan', { jadwal_id: j?.id || null, rombel_id: it.siswa.rombel_id, pembina_id: j?.pembina_id || null, tanggal: it.tanggal });
      pertemuan.push(p);
    }
    hasil.push({ pertemuan_id: p.id, siswa_id: it.siswa.id, status: it.status, keterangan: it.keterangan });
  }
  await db.upsert('absen_siswa', hasil, 'pertemuan_id,siswa_id');
}
