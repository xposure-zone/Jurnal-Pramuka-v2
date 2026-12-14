// "Database" di memori browser untuk Mode Preview. Hilang saat halaman dimuat ulang.
import { mockData } from './mockData';

export const mem = structuredClone(mockData);
export const idBaru = () => Math.random().toString(36).slice(2, 10);

const UNIK = {
  admin: [['email']], pembina: [['username']], rombel: [['nama', 'tahun_ajaran']], siswa: [['nis']],
  absen_pembina: [['pembina_id', 'tanggal']], pertemuan: [['jadwal_id', 'tanggal']],
  absen_siswa: [['pertemuan_id', 'siswa_id']], jurnal: [['pertemuan_id']],
};
const TAHAN = {
  rombel: [['siswa', 'rombel_id'], ['jadwal', 'rombel_id'], ['pertemuan', 'rombel_id']],
  pembina: [['jadwal', 'pembina_id'], ['pertemuan', 'pembina_id'], ['absen_pembina', 'pembina_id']],
  siswa: [['absen_siswa', 'siswa_id']], jadwal: [['pertemuan', 'jadwal_id']],
};
const IKUT = {
  materi: [['komentar_materi', 'materi_id']], komentar_materi: [['komentar_materi', 'parent_id']],
  pertemuan: [['absen_siswa', 'pertemuan_id'], ['jurnal', 'pertemuan_id']],
  rombel: [['libur', 'rombel_id']], pembina: [['komentar_materi', 'pembina_id']],
};
const publik = (table, r) => {
  const { password, ...sisa } = r;
  return sisa;
};
function cekUnik(table, row) {
  for (const kunci of UNIK[table] || []) {
    if (kunci.some((k) => row[k] == null)) continue;
    if (mem[table].some((r) => r.id !== row.id && kunci.every((k) => r[k] === row[k]))) {
      throw new Error('Data dengan nilai yang sama sudah ada.');
    }
  }
}

export function memList(table, { filters = [], order = 'id', asc = true }) {
  const ops = { eq: (a, b) => a === b, gte: (a, b) => a >= b, lte: (a, b) => a <= b, in: (a, b) => b.includes(a) };
  return mem[table]
    .filter((r) => filters.every(([op, k, v]) => ops[op](r[k], v)))
    .sort((a, b) => String(a[order] ?? '').localeCompare(String(b[order] ?? '')) * (asc ? 1 : -1))
    .map((r) => publik(table, { ...r }));
}
export function memInsert(table, row) {
  const baru = { id: idBaru(), dibuat_pada: new Date().toISOString(), ...row };
  cekUnik(table, baru);
  mem[table].push(baru);
  return publik(table, { ...baru });
}
export function memUpdate(table, id, patch) {
  const r = mem[table].find((x) => x.id === id);
  if (!r) throw new Error('Data tidak ditemukan.');
  cekUnik(table, { ...r, ...patch });
  Object.assign(r, patch);
  return publik(table, { ...r });
}
export function memRemove(table, id) {
  for (const [t, k] of TAHAN[table] || []) {
    if (mem[t].some((r) => r[k] === id)) throw new Error('Data ini masih dipakai atau punya riwayat. Nonaktifkan saja bila tidak digunakan lagi.');
  }
  for (const [t, k] of IKUT[table] || []) mem[t].filter((r) => r[k] === id).forEach((r) => memRemove(t, r.id));
  mem[table] = mem[table].filter((r) => r.id !== id);
}
export function memUpsert(table, rows, onConflict) {
  const kunci = onConflict.split(',');
  for (const row of rows) {
    const ada = mem[table].find((r) => kunci.every((k) => r[k] === row[k]));
    if (ada) memUpdate(table, ada.id, row);
    else memInsert(table, row);
  }
}
export function memSimpanPembina(p) {
  const data = { username: String(p.username || '').trim().toLowerCase(), nama: String(p.nama || '').trim(), no_hp: p.no_hp || null, aktif: p.aktif !== false };
  if (!data.nama || data.username.length < 3) throw new Error('Nama wajib diisi dan username minimal 3 karakter');
  if (p.password && p.password.length < 8) throw new Error('Password minimal 8 karakter');
  if (p.password) data.password = p.password;
  if (p.id) return memUpdate('pembina', p.id, data).id;
  if (!p.password) throw new Error('Password wajib untuk akun baru');
  return memInsert('pembina', data).id;
}
export function previewLoginAdmin(email, password) {
  const a = mem.admin.find((x) => x.email === email && x.password === password);
  if (!a) throw new Error('Email atau password salah.');
  if (!a.aktif) throw new Error('Akun ini dinonaktifkan. Hubungi SuperAdmin.');
  const sis = mem.pengaturan_sistem[0];
  if (a.peran !== 'superadmin' && sis.pemeliharaan) throw new Error(sis.pesan_pemeliharaan);
  return { role: a.peran === 'superadmin' ? 'superadmin' : 'admin', id: a.id, nama: a.nama };
}
