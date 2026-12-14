// Akses data admin. Produksi: query langsung ke Supabase (dilindungi RLS is_admin()).
import { getSupabase, cek } from './supabase';

const KOLOM = { pembina: 'id,username,nama,no_hp,aktif,dibuat_pada' };

export const db = {
  // filters: [['eq'|'gte'|'lte', kolom, nilai]]
  async list(table, { filters = [], order = 'id', asc = true } = {}) {
    if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') return (await import('./previewStore')).memList(table, { filters, order, asc });
    const hasil = [];
    const ukuran = 1000; // batas baris per permintaan Supabase
    for (let awal = 0; ; awal += ukuran) {
      let q = getSupabase().from(table).select(KOLOM[table] || '*');
      for (const [op, k, v] of filters) q = q[op](k, v);
      q = q.order(order, { ascending: asc });
      if (order !== 'id') q = q.order('id');
      const data = cek(await q.range(awal, awal + ukuran - 1));
      hasil.push(...data);
      if (data.length < ukuran) return hasil;
    }
  },
  // Log audit, dibaca per halaman (terbaru dulu). sebelum = id terakhir dari halaman sebelumnya.
  async listLog({ tabel = '', dari = '', sampai = '', sebelum = null, batas = 50 } = {}) {
    const awal = dari ? new Date(`${dari}T00:00:00`).toISOString() : '';
    const akhir = sampai ? new Date(`${sampai}T23:59:59.999`).toISOString() : '';
    if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') {
      const { mem } = await import('./previewStore');
      return mem.audit_log.filter((r) => (!tabel || r.tabel === tabel) && (!awal || r.waktu >= awal) && (!akhir || r.waktu <= akhir) && (sebelum == null || r.id < sebelum))
        .sort((a, b) => b.id - a.id).slice(0, batas);
    }
    let q = getSupabase().from('audit_log').select('*').order('id', { ascending: false }).limit(batas);
    if (tabel) q = q.eq('tabel', tabel);
    if (awal) q = q.gte('waktu', awal);
    if (akhir) q = q.lte('waktu', akhir);
    if (sebelum != null) q = q.lt('id', sebelum);
    return cek(await q);
  },
  // Ambil baris dengan kolom bernilai salah satu dari values (dipecah agar URL tidak terlalu panjang)
  async listIn(table, kolom, values) {
    const hasil = [];
    for (let i = 0; i < values.length; i += 100) {
      hasil.push(...await db.list(table, { filters: [['in', kolom, values.slice(i, i + 100)]] }));
    }
    return hasil;
  },
  async insert(table, row) {
    if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') return (await import('./previewStore')).memInsert(table, row);
    return cek(await getSupabase().from(table).insert(row).select().single());
  },
  async update(table, id, patch) {
    if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') return (await import('./previewStore')).memUpdate(table, id, patch);
    return cek(await getSupabase().from(table).update(patch).eq('id', id).select(KOLOM[table] || '*').single());
  },
  async remove(table, id) {
    if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') return (await import('./previewStore')).memRemove(table, id);
    cek(await getSupabase().from(table).delete().eq('id', id));
  },
  async upsert(table, rows, onConflict) {
    if (!rows.length) return;
    if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') return (await import('./previewStore')).memUpsert(table, rows, onConflict);
    for (let i = 0; i < rows.length; i += 500) {
      cek(await getSupabase().from(table).upsert(rows.slice(i, i + 500), { onConflict }));
    }
  },
  async simpanPembina(p) {
    if (/[@\s]/.test(String(p.username || '').trim())) throw new Error('Username tidak boleh memakai spasi atau tanda @.');
    if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') return (await import('./previewStore')).memSimpanPembina(p);
    return cek(await getSupabase().rpc('admin_simpan_pembina', {
      p_id: p.id || null, p_username: p.username, p_password: p.password || '',
      p_nama: p.nama, p_no_hp: p.no_hp || null, p_aktif: p.aktif !== false,
    }));
  },
  async unggahMateri(file) {
    if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') return URL.createObjectURL(file);
    const ext = file.name.split('.').pop().toLowerCase();
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error } = await getSupabase().storage.from('materi').upload(path, file, { contentType: MIME[ext] });
    if (error) throw new Error(`Gagal mengunggah: ${error.message}`);
    return path;
  },
  async hapusFile(path) {
    if (!path) return;
    if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') { URL.revokeObjectURL(path); return; }
    cek(await getSupabase().storage.from('materi').remove([path]));
  },
};

export const MIME = {
  pdf: 'application/pdf', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
};

export function urlFile(path) {
  if (!path) return null;
  if (path.startsWith('blob:')) return path;
  if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') return null;
  return getSupabase().storage.from('materi').getPublicUrl(path).data.publicUrl;
}

export async function infoPublik() {
  if (process.env.NEXT_PUBLIC_IS_PREVIEW === 'true') {
    const { memList } = await import('./previewStore');
    const { pemeliharaan, pesan_pemeliharaan } = memList('pengaturan_sistem', {})[0];
    return { ...memList('pengaturan', {})[0], pemeliharaan, pesan_pemeliharaan };
  }
  return cek(await getSupabase().rpc('info_publik'));
}
