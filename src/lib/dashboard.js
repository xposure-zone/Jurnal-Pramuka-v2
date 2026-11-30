// Perhitungan dashboard berdasarkan periode
import { STATUS, tambahHari } from './utils';
import { statusJurnal, persen } from './rekap';

export const PERIODE = [
  { id: 'minggu', label: 'Mingguan', ket: '7 hari terakhir' },
  { id: 'bulan', label: 'Bulanan', ket: '30 hari terakhir' },
  { id: 'tahun', label: 'Tahunan', ket: '12 bulan terakhir' },
];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const pendek = (t) => `${Number(t.slice(8))} ${BULAN[Number(t.slice(5, 7)) - 1]}`;
const selisihHari = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const awalBulanGeser = (today, n) => {
  const d = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + n, 1));
  return d.toISOString().slice(0, 10);
};

export function rentangPeriode(id, today) {
  if (id === 'tahun') {
    const buckets = Array.from({ length: 12 }, (_, i) => {
      const dari = awalBulanGeser(today, i - 11);
      return { label: BULAN[Number(dari.slice(5, 7)) - 1], dari, sampai: tambahHari(awalBulanGeser(today, i - 10), -1) };
    });
    const dari = buckets[0].dari;
    const dariLalu = awalBulanGeser(today, -23);
    return { dari, sampai: today, dariLalu, sampaiLalu: tambahHari(dariLalu, selisihHari(dari, today)), buckets };
  }
  const [hari, lebar] = id === 'minggu' ? [7, 1] : [30, 6];
  const dari = tambahHari(today, 1 - hari);
  const buckets = Array.from({ length: hari / lebar }, (_, i) => {
    const a = tambahHari(dari, i * lebar);
    return { label: pendek(a), dari: a, sampai: tambahHari(a, lebar - 1) };
  });
  return { dari, sampai: today, dariLalu: tambahHari(dari, -hari), sampaiLalu: tambahHari(dari, -1), buckets };
}

const dalam = (t, dari, sampai) => t >= dari && t <= sampai;

export function ringkasPeriode(d, dari, sampai) {
  const pt = d.pertemuan.filter((p) => dalam(p.tanggal, dari, sampai));
  const ids = new Set(pt.map((p) => p.id));
  const absen = d.absenSiswa.filter((a) => ids.has(a.pertemuan_id));
  const komposisi = Object.fromEntries(STATUS.map((s) => [s, absen.filter((a) => a.status === s).length]));
  const sesi = statusJurnal(d.jadwal, d.libur, d.pertemuan, d.jurnal, dari, sampai, d.zona);
  return {
    komposisi,
    latihan: new Set(absen.map((a) => a.pertemuan_id)).size,
    jurnalTerisi: d.jurnal.filter((j) => ids.has(j.pertemuan_id)).length,
    jurnalTertunda: sesi.filter((s) => !s.terisi).length,
    persenHadir: absen.length ? persen(komposisi.hadir, absen.length) : null,
    persenJurnal: sesi.length ? persen(sesi.filter((s) => s.terisi).length, sesi.length) : null,
  };
}

export function tren(d, buckets) {
  const hasil = buckets.map((b) => ({ label: b.label, ...ringkasPeriode(d, b.dari, b.sampai) }));
  return { label: hasil.map((h) => h.label), hadir: hasil.map((h) => h.persenHadir), jurnal: hasil.map((h) => h.persenJurnal) };
}
