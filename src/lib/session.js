import { IS_PREVIEW } from './config';
import { getSupabase, cek } from './supabase';
import { infoPublik } from './db';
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
    const s = previewLoginAdmin(email, password);
    simpanSesi(s);
    return s.role;
  }
  const sb = getSupabase();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw new Error('Email atau password salah.');
  const admin = cek(await sb.from('admin').select('id,nama,peran,aktif').eq('id', data.user.id).maybeSingle());
  const tolak = async (pesan) => { await sb.auth.signOut(); throw new Error(pesan); };
  if (!admin) await tolak('Akun ini belum terdaftar sebagai admin.');
  if (!admin.aktif) await tolak('Akun ini dinonaktifkan. Hubungi SuperAdmin.');
  if (admin.peran !== 'superadmin') {
    const info = await infoPublik();
    if (info?.pemeliharaan) await tolak(info.pesan_pemeliharaan || 'Aplikasi sedang dalam pemeliharaan.');
  }
  const role = admin.peran === 'superadmin' ? 'superadmin' : 'admin';
  simpanSesi({ role, id: admin.id, nama: admin.nama });
  return role;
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
    return loginAdmin(id, password);
  }
  await loginPembina(id, password);
  return 'pembina';
}

// Memastikan sesi masih sah untuk peran yang diminta
export async function periksaSesi(role) {
  const s = sesiAktif();
  // Halaman admin juga boleh dibuka SuperAdmin; halaman SuperAdmin hanya untuk SuperAdmin
  const cocok = role === 'admin' ? s?.role === 'admin' || s?.role === 'superadmin' : s?.role === role;
  if (!cocok) return null;
  if (!IS_PREVIEW && (s.role === 'admin' || s.role === 'superadmin')) {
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
    if (!IS_PREVIEW && (s?.role === 'admin' || s?.role === 'superadmin')) cek(await getSupabase().auth.signOut());
  } catch { /* sesi lokal tetap dihapus */ }
  hapusSesi();
}
