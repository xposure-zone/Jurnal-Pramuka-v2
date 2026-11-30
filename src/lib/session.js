import { IS_PREVIEW } from './config';
import { getSupabase, cek } from './supabase';
import { pembinaApi } from './pembinaApi';

const KEY = 'jpp_session';

export function bacaSesi() {
  try { return JSON.parse(window.localStorage.getItem(KEY)); } catch { return null; }
}
let memori = null;
export function simpanSesi(s) {
  memori = s;
  try { window.localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* penyimpanan browser diblokir: sesi hanya di memori */ }
}
export function hapusSesi() {
  memori = null;
  try { window.localStorage.removeItem(KEY); } catch { /* abaikan */ }
}
export const sesiAktif = () => bacaSesi() || memori;

export async function loginAdmin(email, password) {
  if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') {
    const { previewLoginAdmin } = await import('./previewStore');
    simpanSesi(previewLoginAdmin(email, password));
    return;
  }
  const sb = getSupabase();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error('Email atau password salah.');
  const admin = cek(await sb.from('admin').select('id,nama').eq('id', data.user.id).maybeSingle());
  if (!admin) {
    await sb.auth.signOut();
    throw new Error('Akun ini belum terdaftar sebagai admin.');
  }
  simpanSesi({ role: 'admin', id: admin.id, nama: admin.nama });
}

export async function loginPembina(username, password) {
  const r = await pembinaApi('pembina_login', { p_username: username, p_password: password }, false);
  if (!r.ok) throw new Error(r.pesan);
  simpanSesi({ role: 'pembina', id: r.id, nama: r.nama, token: r.token });
}

// Satu form untuk semua: isian ber-"@" adalah email admin, selain itu username pembina
export async function login(akun, password) {
  const id = akun.trim();
  if (id.includes('@')) {
    await loginAdmin(id, password);
    return 'admin';
  }
  await loginPembina(id, password);
  return 'pembina';
}

// Memastikan sesi masih sah untuk peran yang diminta
export async function periksaSesi(role) {
  const s = sesiAktif();
  if (!s || s.role !== role) return null;
  if (!IS_PREVIEW && role === 'admin') {
    const sb = getSupabase();
    const { data } = await sb.auth.getSession();
    if (!data.session || data.session.user.id !== s.id) { hapusSesi(); return null; }
  }
  return s;
}

export async function logout() {
  const s = sesiAktif();
  try {
    if (s?.role === 'pembina') await pembinaApi('pembina_logout', {});
    if (!IS_PREVIEW && s?.role === 'admin') cek(await getSupabase().auth.signOut());
  } catch { /* sesi lokal tetap dihapus */ }
  hapusSesi();
}
