'use client';
import { useState } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { Card, Table, Modal, Field, Input, Pesan, useAksi } from './ui';

export default function CrudCard({ title, columns, rows, fields, baru, simpan, hapus, onDone, tools, cari = [] }) {
  const [form, setForm] = useState(null);
  const [q, setQ] = useState('');
  const { busy, pesan, setPesan, jalankan } = useAksi();
  const tampil = q ? rows.filter((r) => cari.some((k) => String(r[k] ?? '').toLowerCase().includes(q.toLowerCase()))) : rows;

  async function kirim(e) {
    e.preventDefault();
    const ok = await jalankan(async () => { await simpan(form); await onDone(); }, 'Data tersimpan.');
    if (ok) setForm(null);
  }
  async function buang(r) {
    if (!window.confirm('Hapus data ini?')) return;
    await jalankan(async () => { await hapus(r); await onDone(); }, 'Data dihapus.');
  }

  return (
    <Card
      title={title}
      actions={<>{tools}<button type="button" className="btn-primary" onClick={() => { setPesan(null); setForm({ ...baru }); }}><Plus size={16} /> Tambah</button></>}
    >
      {!form && <Pesan pesan={pesan} />}
      {cari.length > 0 && (
        <div className="relative mb-3">
          <Search size={16} className="absolute left-3 top-3 text-stone-400" />
          <input className="input !pl-9" placeholder="Cari..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      )}
      <Table
        columns={columns}
        rows={tampil}
        aksi={(r) => (
          <>
            <button type="button" className="btn-soft !px-2" aria-label="Ubah" onClick={() => { setPesan(null); setForm({ ...r }); }}><Pencil size={15} /></button>
            <button type="button" className="btn-danger !px-2" aria-label="Hapus" disabled={busy} onClick={() => buang(r)}><Trash2 size={15} /></button>
          </>
        )}
      />
      {form && (
        <Modal title={form.id ? 'Ubah data' : 'Tambah data'} onClose={() => setForm(null)}>
          <Pesan pesan={pesan} />
          <form onSubmit={kirim} className="space-y-3">
            {fields.map((f) => (
              <Field key={f.key} label={f.label}>
                <Input field={{ ...f, required: typeof f.required === 'function' ? f.required(form) : f.required }} value={form[f.key]} onChange={(v) => setForm((s) => ({ ...s, [f.key]: v }))} />
              </Field>
            ))}
            <button className="btn-primary w-full" disabled={busy}>{busy ? 'Menyimpan...' : 'Simpan'}</button>
          </form>
        </Modal>
      )}
    </Card>
  );
}
