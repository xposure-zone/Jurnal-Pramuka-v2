'use client';
import { useState } from 'react';
import { Plus, Pencil, Trash2, MessageCircle } from 'lucide-react';
import { useData, useAksi, Muat, Card, Judul, Modal, Field, Pesan, Empty } from '@/components/ui';
import Komentar from '@/components/Komentar';
import Lampiran from '@/components/Lampiran';
import { db, MIME } from '@/lib/db';
import { muatMaster } from '@/lib/admin';
import { sesiAktif } from '@/lib/session';
import { fmtWaktu, urlAman } from '@/lib/utils';

const KOSONG = { judul: '', deskripsi: '', tautan: '', file_path: null, file_nama: null };

export default function MateriAdmin() {
  const state = useData(() => muatMaster('materi', 'komentar_materi', 'pembina', 'admin'));
  const [form, setForm] = useState(null);
  const [file, setFile] = useState(null);
  const [buka, setBuka] = useState(null);
  const { busy, pesan, setPesan, jalankan } = useAksi();
  const mulai = (m) => { setPesan(null); setFile(null); setForm({ ...m }); };

  async function simpan(e) {
    e.preventDefault();
    const ok = await jalankan(async () => {
      const tautan = (form.tautan || '').trim();
      if (tautan && !urlAman(tautan)) throw new Error('Tautan harus diawali http:// atau https://');
      if (file) {
        if (!MIME[file.name.split('.').pop().toLowerCase()]) throw new Error('Jenis file harus PDF, Word, PowerPoint, atau gambar (JPG, PNG, WEBP).');
        if (file.size > 10 * 1024 * 1024) throw new Error('Ukuran file maksimal 10 MB.');
      }
      let { file_path, file_nama } = form;
      const lama = form.id ? state.data.materi.find((m) => m.id === form.id)?.file_path : null;
      let baru = null;
      if (file) { baru = await db.unggahMateri(file); file_path = baru; file_nama = file.name; }
      const row = { judul: form.judul.trim(), deskripsi: form.deskripsi || null, tautan: tautan || null, file_path, file_nama };
      try {
        if (form.id) await db.update('materi', form.id, row);
        else await db.insert('materi', { ...row, admin_id: sesiAktif().id });
      } catch (err) {
        if (baru) await db.hapusFile(baru);
        throw err;
      }
      if (lama && lama !== file_path) await db.hapusFile(lama);
      await state.reload();
    }, 'Materi tersimpan.');
    if (ok) setForm(null);
  }
  const hapus = (m) => window.confirm('Hapus materi beserta komentarnya?') && jalankan(async () => {
    await db.remove('materi', m.id);
    await db.hapusFile(m.file_path);
    await state.reload();
  }, 'Materi dihapus.');

  return (
    <>
      <Judul sub="Materi terlihat oleh semua pembina">Materi</Judul>
      <button type="button" className="btn-primary mb-4" onClick={() => mulai(KOSONG)}><Plus size={16} /> Bagikan materi</button>
      {!form && <Pesan pesan={pesan} />}
      <Muat state={state}>
        {(d) => {
          const urut = [...d.materi].sort((a, b) => b.dibuat_pada.localeCompare(a.dibuat_pada));
          if (!urut.length) return <Card><Empty /></Card>;
          return urut.map((m) => {
            const komentar = d.komentar_materi.filter((k) => k.materi_id === m.id).map((k) => ({
              ...k, dari_admin: !!k.admin_id, bisaHapus: true,
              penulis: k.admin_id ? d.adminMap.get(k.admin_id)?.nama : d.pembinaMap.get(k.pembina_id)?.nama,
            }));
            return (
              <Card key={m.id} title={m.judul} actions={(
                <>
                  <button type="button" className="btn-soft !px-2" aria-label="Ubah" onClick={() => mulai(m)}><Pencil size={15} /></button>
                  <button type="button" className="btn-danger !px-2" aria-label="Hapus" disabled={busy} onClick={() => hapus(m)}><Trash2 size={15} /></button>
                </>
              )}>
                <p className="mb-1 text-xs text-muted">{fmtWaktu(m.dibuat_pada, d.g.zona_waktu)}</p>
                {m.deskripsi && <p className="mb-3 whitespace-pre-wrap text-sm">{m.deskripsi}</p>}
                <Lampiran materi={m} />
                <button type="button" className="mt-3 flex items-center gap-1 text-sm font-semibold text-pramuka-700" onClick={() => setBuka(buka === m.id ? null : m.id)}><MessageCircle size={16} /> {komentar.length} komentar</button>
                {buka === m.id && (
                  <div className="mt-3">
                    <Komentar
                      komentar={komentar}
                      zona={d.g.zona_waktu}
                      onKirim={async (isi, parent) => { await db.insert('komentar_materi', { materi_id: m.id, admin_id: sesiAktif().id, pembina_id: null, parent_id: parent, isi }); await state.reload(); }}
                      onHapus={async (id) => { await db.remove('komentar_materi', id); await state.reload(); }}
                    />
                  </div>
                )}
              </Card>
            );
          });
        }}
      </Muat>
      {form && (
        <Modal title={form.id ? 'Ubah materi' : 'Bagikan materi'} onClose={() => setForm(null)}>
          <Pesan pesan={pesan} />
          <form onSubmit={simpan} className="space-y-3">
            <Field label="Judul"><input className="input" required value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} /></Field>
            <Field label="Deskripsi"><textarea className="input" rows={4} value={form.deskripsi || ''} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} /></Field>
            <Field label="Tautan YouTube / Drive (opsional)"><input type="url" className="input" placeholder="https://" value={form.tautan || ''} onChange={(e) => setForm({ ...form, tautan: e.target.value })} /></Field>
            <Field label="File: PDF, Word, PowerPoint, gambar (maks. 10 MB)">
              <input type="file" className="input" accept={Object.keys(MIME).map((x) => `.${x}`).join(',')} onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </Field>
            {form.file_path && !file && (
              <div className="text-sm">File saat ini: {form.file_nama} <button type="button" className="font-semibold text-red-600" onClick={() => setForm({ ...form, file_path: null, file_nama: null })}>Lepas</button></div>
            )}
            <button className="btn-primary w-full" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan'}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
