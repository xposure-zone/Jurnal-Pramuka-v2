// Seluruh akses data pembina lewat fungsi database (RPC) yang memeriksa token.
import { getSupabase, cek } from './supabase';
import { sesiAktif, hapusSesi } from './session';

export async function pembinaApi(fn, args = {}, pakaiToken = true) {
  const params = pakaiToken ? { p_token: sesiAktif()?.token, ...args } : args;
  try {
    if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') {
      const { previewRpc } = await import('./previewRpc');
      return previewRpc(fn, params);
    }
    return cek(await getSupabase().rpc(fn, params));
  } catch (e) {
    if (e.message?.includes('SESI_BERAKHIR')) {
      hapusSesi();
      window.location.assign('/login');
      throw new Error('Sesi berakhir. Silakan masuk kembali.');
    }
    throw e;
  }
}
