// Pengingat dihitung dari data yang sudah ada (tidak ada tabel notifikasi)
import { pembinaApi } from './pembinaApi';
import { muatMaster, diRentang } from './admin';
import { db } from './db';
import { statusJurnal, jadwalBerlaku } from './rekap';
import { hariIni, tambahHari } from './utils';

export async function muatNotifikasi(role) {
  const hasil = [];
  if (role === 'pembina') {
    const d = await pembinaApi('pembina_data');
    const zona = d.pengaturan.zona_waktu;
    const today = hariIni(zona);
    const adaJadwal = d.jadwal.some((j) => jadwalBerlaku(j, today, d.libur));
    if (adaJadwal && !d.absen_pembina.some((a) => a.tanggal === today)) hasil.push({ teks: 'Anda belum ceklok hari ini', href: '/pembina/ceklok' });
    const tunda = statusJurnal(d.jadwal, d.libur, d.pertemuan, d.jurnal, tambahHari(today, -30), today, zona).filter((s) => !s.terisi).length;
    if (tunda) hasil.push({ teks: `${tunda} jurnal belum diisi (30 hari terakhir)`, href: '/pembina/jurnal' });
    return hasil;
  }
  const m = await muatMaster('pembina', 'jadwal', 'libur');
  const { today, zona_waktu: zona } = m.g;
  const dari = tambahHari(today, -6);
  const [absen, pertemuan] = await Promise.all([diRentang('absen_pembina', today, today), diRentang('pertemuan', dari, today)]);
  const jurnal = await db.listIn('jurnal', 'pertemuan_id', pertemuan.map((p) => p.id));
  if (m.g.latitude == null) hasil.push({ teks: 'Titik lokasi ceklok belum diatur', href: '/admin/pengaturan' });
  const wajib = new Set(m.jadwal.filter((j) => jadwalBerlaku(j, today, m.libur)).map((j) => j.pembina_id));
  const belum = [...wajib].filter((id) => !absen.some((a) => a.pembina_id === id)).length;
  if (belum) hasil.push({ teks: `${belum} pembina berjadwal belum ceklok hari ini`, href: '/admin/rekap-pembina' });
  const tunda = statusJurnal(m.jadwal, m.libur, pertemuan, jurnal, dari, today, zona).filter((s) => !s.terisi).length;
  if (tunda) hasil.push({ teks: `${tunda} jurnal belum diisi (7 hari terakhir)`, href: '/admin/rekap-jurnal' });
  return hasil;
}
