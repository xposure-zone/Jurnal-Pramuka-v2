// Pengelolaan akun Admin oleh SuperAdmin.
// Produksi: lewat Supabase Edge Function "kelola-admin" (butuh kunci service role di server).
import { db } from './db';
import { IS_PREVIEW } from './config';
import { getSupabase } from './supabase';

async function panggil(aksi, data) {
  const { data: hasil, error } = await getSupabase().functions.invoke('kelola-admin', { body: { aksi, ...data } });
  if (error) {
    let teks = 'Gagal menghubungi server. Pastikan Edge Function "kelola-admin" sudah di-deploy.';
    try { const j = await error.context.json(); if (j?.pesan) teks = j.pesan; } catch { /* pakai pesan bawaan */ }
    throw new Error(teks);
  }
  if (!hasil?.ok) throw new Error(hasil?.pesan || 'Gagal.');
  return hasil;
}

const cekPassword = (p) => { if (String(p || '').length < 8 || p.length > 72) throw new Error('Password 8 sampai 72 karakter.'); };

export const superadmin = {
  async daftarAdmin() {
    const semua = await db.list('admin', { order: 'nama' });
    return semua.filter((a) => a.peran === 'admin');
  },
  async tambah({ nama, email, password }) {
    cekPassword(password);
    if (IS_PREVIEW) return db.insert('admin', { nama: nama.trim(), email: email.trim().toLowerCase(), password, peran: 'admin', aktif: true });
    return panggil('tambah', { nama, email, password });
  },
  async resetPassword(id, password) {
    cekPassword(password);
    if (IS_PREVIEW) return db.update('admin', id, { password });
    return panggil('reset', { id, password });
  },
  async setAktif(id, aktif) {
    if (IS_PREVIEW) return db.update('admin', id, { aktif });
    return panggil('status', { id, aktif });
  },
  async ambilSistem() {
    const [s] = await db.list('pengaturan_sistem');
    if (!s) throw new Error('Pengaturan sistem tidak ditemukan. Jalankan supabase/schema.sql.');
    return s;
  },
  simpanSistem: (patch) => db.update('pengaturan_sistem', 1, patch),
};
