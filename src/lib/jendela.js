// Jendela waktu ceklok berdasarkan jadwal (aturan sama dengan fungsi pembina_ceklok di database)
import { jadwalBerlaku } from './rekap';

export const keMenit = (jam) => Number(jam.slice(0, 2)) * 60 + Number(jam.slice(3, 5));
export const keJam = (m) => {
  const x = Math.min(Math.max(m, 0), 1439);
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};

export function aturanWaktu(g) {
  return {
    buka: g.ceklok_buka_menit ?? 30,
    pulangAwal: g.ceklok_pulang_awal_menit ?? 0,
    batasPulang: g.ceklok_batas_pulang_menit ?? 120,
  };
}

// menit = menit sejak 00:00 pada zona waktu sekolah
export function statusCeklok({ jadwal, libur, pengaturan }, tanggal, menit) {
  const a = aturanWaktu(pengaturan);
  const hari = jadwal.filter((j) => jadwalBerlaku(j, tanggal, libur)).sort((x, y) => x.jam_mulai.localeCompare(y.jam_mulai));
  if (!hari.length) return { jadwal: hari, datang: null, pulang: null };
  const datang = hari.map((j) => ({ dari: Math.max(keMenit(j.jam_mulai) - a.buka, 0), sampai: keMenit(j.jam_selesai) }));
  const akhir = Math.max(...hari.map((j) => keMenit(j.jam_selesai)));
  const pulang = { dari: akhir - a.pulangAwal, sampai: Math.min(akhir + a.batasPulang, 1439) };
  const dalam = (w) => menit >= w.dari && menit <= w.sampai;
  return {
    jadwal: hari,
    datang: {
      boleh: datang.some(dalam),
      lewat: menit > Math.max(...datang.map((w) => w.sampai)),
      teks: datang.map((w) => `${keJam(w.dari)}-${keJam(w.sampai)}`).join(', '),
    },
    pulang: { boleh: dalam(pulang), lewat: menit > pulang.sampai, teks: `${keJam(pulang.dari)}-${keJam(pulang.sampai)}` },
  };
}
