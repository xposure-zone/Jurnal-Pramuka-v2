// Edge Function: SuperAdmin mengelola akun Admin dari dalam aplikasi.
// Membuat akun login butuh kunci service role, yang TIDAK BOLEH ada di browser. Karena itu
// pekerjaan ini dilakukan di sini, setelah memastikan pemanggilnya benar-benar SuperAdmin.
// Deploy: supabase functions deploy kelola-admin --no-verify-jwt   (token diperiksa di bawah)
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const balas = (status: number, isi: Record<string, unknown>) =>
  new Response(JSON.stringify(isi), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const gagal = (status: number, pesan: string) => balas(status, { ok: false, pesan });

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return gagal(405, 'Metode tidak didukung.');
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const layanan = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!token) return gagal(401, 'Belum masuk.');

    // Klien atas nama pemanggil: semua tulis ke tabel admin lewat RLS, sehingga log audit
    // mencatat SuperAdmin sebagai pelakunya.
    const pemanggil = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: u, error: eu } = await pemanggil.auth.getUser(token);
    if (eu || !u?.user) return gagal(401, 'Sesi tidak valid. Silakan masuk kembali.');
    const { data: super_ } = await pemanggil.rpc('is_superadmin');
    if (super_ !== true) return gagal(403, 'Hanya SuperAdmin yang boleh melakukan ini.');

    const admin = createClient(url, layanan, { auth: { persistSession: false, autoRefreshToken: false } });
    const b = await req.json();
    const password = String(b.password ?? '');
    const cekPassword = () => (password.length < 8 || password.length > 72 ? 'Password 8 sampai 72 karakter.' : '');

    // Target harus akun "admin" (bukan SuperAdmin)
    const ambilTarget = async () => {
      if (!UUID.test(String(b.id ?? ''))) return null;
      const { data } = await pemanggil.from('admin').select('id,peran').eq('id', b.id).eq('peran', 'admin').maybeSingle();
      return data;
    };

    if (b.aksi === 'tambah') {
      const nama = String(b.nama ?? '').trim();
      const email = String(b.email ?? '').trim().toLowerCase();
      if (!nama || nama.length > 100) return gagal(400, 'Nama wajib diisi (maksimal 100 karakter).');
      if (!EMAIL.test(email) || email.length > 200) return gagal(400, 'Email tidak valid.');
      const p = cekPassword();
      if (p) return gagal(400, p);

      const { data: baru, error } = await admin.auth.admin.createUser({
        email, password, email_confirm: true, user_metadata: { wajib_ganti_password: true },
      });
      if (error || !baru?.user) {
        const sudah = /already|registered|exists/i.test(error?.message ?? '');
        return gagal(sudah ? 409 : 400, sudah ? 'Email sudah terdaftar.' : 'Gagal membuat akun.');
      }
      const { error: ei } = await pemanggil.from('admin').insert({ id: baru.user.id, nama, email, peran: 'admin', aktif: true });
      if (ei) {
        await admin.auth.admin.deleteUser(baru.user.id); // jangan tinggalkan akun login tanpa data admin
        return gagal(400, 'Gagal menyimpan data admin.');
      }
      return balas(200, { ok: true, id: baru.user.id });
    }

    if (b.aksi === 'reset') {
      const p = cekPassword();
      if (p) return gagal(400, p);
      if (!(await ambilTarget())) return gagal(404, 'Akun admin tidak ditemukan.');
      const { error } = await admin.auth.admin.updateUserById(b.id, { password, user_metadata: { wajib_ganti_password: true } });
      if (error) return gagal(400, 'Gagal mengatur ulang password.');
      return balas(200, { ok: true });
    }

    if (b.aksi === 'status') {
      if (typeof b.aktif !== 'boolean') return gagal(400, 'Status tidak valid.');
      if (!(await ambilTarget())) return gagal(404, 'Akun admin tidak ditemukan.');
      const { error: ep } = await pemanggil.from('admin').update({ aktif: b.aktif }).eq('id', b.id);
      if (ep) return gagal(400, 'Gagal mengubah status.');
      // Blokir juga di lapisan login agar token yang masih berlaku tidak bisa diperbarui
      await admin.auth.admin.updateUserById(b.id, { ban_duration: b.aktif ? 'none' : '876000h' });
      return balas(200, { ok: true });
    }

    return gagal(400, 'Aksi tidak dikenal.');
  } catch (_) {
    return gagal(500, 'Terjadi kesalahan pada server.');
  }
});
