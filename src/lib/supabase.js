import { createClient } from '@supabase/supabase-js';

let client = null;

export function getSupabase() {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes('your-project-id') || key === 'your-anon-key-here') {
    throw new Error('Kredensial Supabase belum diisi. Lengkapi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.');
  }
  client = createClient(url, key);
  return client;
}

export function cek({ data, error }) {
  if (error) throw new Error(terjemahkan(error));
  return data;
}

function terjemahkan(e) {
  if (e.code === '23505') return 'Data dengan nilai yang sama sudah ada.';
  if (e.code === '23503') return 'Data ini masih dipakai atau punya riwayat. Nonaktifkan saja bila tidak digunakan lagi.';
  if (e.code === '23514') return 'Ada isian yang tidak sesuai ketentuan.';
  if (e.code === '42501') return 'Akses ditolak.';
  return e.message || 'Terjadi kesalahan pada server.';
}
