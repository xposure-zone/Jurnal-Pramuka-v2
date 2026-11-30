import { db } from './db';
import { hariIni, petakan, urutNama } from './utils';

export async function pengaturanAktif() {
  const [g] = await db.list('pengaturan');
  if (!g) throw new Error('Baris pengaturan tidak ditemukan. Jalankan supabase/schema.sql.');
  return { ...g, today: hariIni(g.zona_waktu) };
}

export async function muatMaster(...tables) {
  const [g, ...rows] = await Promise.all([pengaturanAktif(), ...tables.map((t) => db.list(t))]);
  const hasil = { g };
  tables.forEach((t, i) => {
    hasil[t] = rows[i][0]?.nama !== undefined ? urutNama(rows[i]) : rows[i];
    hasil[`${t}Map`] = petakan(rows[i]);
  });
  return hasil;
}

export const diRentang = (table, dari, sampai) => db.list(table, { filters: [['gte', 'tanggal', dari], ['lte', 'tanggal', sampai]], order: 'tanggal', asc: false });

export const labelRombel = (r) => (r ? `${r.nama} (${r.tahun_ajaran})` : '-');
export const ya = (v) => (v ? 'Ya' : 'Tidak');
export const bacaYa = (v) => !['tidak', 'false', '0', 'nonaktif'].includes(String(v).trim().toLowerCase());
