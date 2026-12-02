'use client';
import { useEffect, useMemo, useState } from 'react';
import { MessageCircle, ArrowLeft, FileText, Image as Gambar, Link2, Video, FolderOpen, Paperclip } from 'lucide-react';
import { fmtWaktu, fmtTgl } from '@/lib/utils';
import { Empty } from './ui';
import Komentar from './Komentar';
import Lampiran from './Lampiran';
import Avatar from './Avatar';
import { pembinaApi as api } from '@/lib/pembinaApi';

const HARI_BARU = 3;

// Jenis lampiran untuk chip kecil di kartu
export function jenisLampiran(m) {
  const items = [];
  if (m.file_path) {
    const n = (m.file_nama || m.file_path).toLowerCase();
    if (/\.(png|jpe?g|gif|webp)$/.test(n)) items.push({ label: 'Gambar', icon: Gambar });
    else if (/\.pdf$/.test(n)) items.push({ label: 'PDF', icon: FileText });
    else if (/\.docx?$/.test(n)) items.push({ label: 'Word', icon: FileText });
    else if (/\.pptx?$/.test(n)) items.push({ label: 'PowerPoint', icon: FileText });
    else items.push({ label: 'File', icon: Paperclip });
  }
  if (m.tautan) {
    if (/youtu\.?be/i.test(m.tautan)) items.push({ label: 'YouTube', icon: Video });
    else if (/drive\.google|docs\.google/i.test(m.tautan)) items.push({ label: 'Drive', icon: FolderOpen });
    else items.push({ label: 'Tautan', icon: Link2 });
  }
  return items;
}

const baru = (m) => Date.now() - new Date(m.dibuat_pada).getTime() < HARI_BARU * 86400000;

function Kartu({ m, jumlah, sekolah, zona, onBuka }) {
  const lampiran = jenisLampiran(m);
  return (
    <li>
      <button type="button" onClick={onBuka} className="card block h-full w-full p-4 text-left transition active:scale-[0.98]" aria-label={`Buka materi ${m.judul}`}>
        <div className="flex items-center gap-3">
          <Avatar nama="Admin" className="h-10 w-10 text-sm" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-heading">Admin{sekolah ? ` • ${sekolah}` : ''}</div>
            <div className="text-xs text-muted">{fmtTgl(m.dibuat_pada, zona)}</div>
          </div>
          {baru(m) && <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-semibold text-[#2b2118]">Baru</span>}
        </div>
        <h3 className="mt-3 text-base font-semibold leading-snug text-heading">{m.judul}</h3>
        {m.deskripsi && <p className="mt-1 line-clamp-2 text-sm text-body">{m.deskripsi}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {lampiran.map(({ label, icon: Icon }) => (
            <span key={label} className="inline-flex items-center gap-1 rounded-full bg-pramuka-50 px-2.5 py-1 text-xs font-medium text-body"><Icon size={13} />{label}</span>
          ))}
          <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-muted"><MessageCircle size={15} />{jumlah} komentar</span>
        </div>
      </button>
    </li>
  );
}

function Detail({ m, komentar, sekolah, zona, onTutup, onKirim, onHapus }) {
  useEffect(() => {
    const f = (e) => e.key === 'Escape' && onTutup();
    window.addEventListener('keydown', f);
    const lama = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', f); document.body.style.overflow = lama; };
  }, [onTutup]);
  return (
    <div role="dialog" aria-modal="true" aria-label={m.judul} className="fixed inset-0 z-50 overflow-y-auto bg-canvas">
      <div className="mx-auto max-w-[720px] pb-10">
        <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-canvas/95 px-3 py-3 backdrop-blur">
          <button type="button" onClick={onTutup} aria-label="Kembali" className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-body"><ArrowLeft size={18} /></button>
          <span className="text-sm font-semibold text-heading">Materi</span>
        </div>
        <article className="px-4 pt-4">
          <div className="flex items-center gap-3">
            <Avatar nama="Admin" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-heading">Admin{sekolah ? ` • ${sekolah}` : ''}</div>
              <div className="text-xs text-muted">{fmtWaktu(m.dibuat_pada, zona)}</div>
            </div>
          </div>
          <h2 className="mt-4 text-xl font-semibold leading-snug text-heading">{m.judul}</h2>
          {m.deskripsi && <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">{m.deskripsi}</p>}
          <div className="mt-4"><Lampiran materi={m} /></div>
          <hr className="my-5 border-line" />
          <Komentar komentar={komentar} zona={zona} onKirim={onKirim} onHapus={onHapus} />
        </article>
      </div>
    </div>
  );
}

// d: hasil pembina_materi; reload: muat ulang setelah komentar; batas: jumlah maksimum kartu (opsional)
export default function FeedMateri({ d, reload, sekolah, zona, batas, cari = '', kosong }) {
  const [buka, setBuka] = useState(null);
  const q = cari.trim().toLowerCase();
  const daftar = useMemo(() => {
    const semua = d.materi.filter((m) => !q || `${m.judul} ${m.deskripsi || ''}`.toLowerCase().includes(q));
    return batas ? semua.slice(0, batas) : semua;
  }, [d, q, batas]);
  const komentarDari = (id) => d.komentar.filter((k) => k.materi_id === id).map((k) => ({ ...k, bisaHapus: k.milik_saya }));
  const aktif = d.materi.find((m) => m.id === buka);
  return (
    <>
      {daftar.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {daftar.map((m) => <Kartu key={m.id} m={m} jumlah={komentarDari(m.id).length} sekolah={sekolah} zona={zona} onBuka={() => setBuka(m.id)} />)}
        </ul>
      ) : <div className="card"><Empty teks={q ? 'Materi tidak ditemukan' : kosong || 'Belum ada materi'} /></div>}
      {aktif && (
        <Detail m={aktif} komentar={komentarDari(aktif.id)} sekolah={sekolah} zona={zona} onTutup={() => setBuka(null)}
          onKirim={async (isi, parent) => { await api('pembina_komentar', { p_materi: aktif.id, p_parent: parent, p_isi: isi }); await reload(); }}
          onHapus={async (id) => { await api('pembina_hapus_komentar', { p_id: id }); await reload(); }} />
      )}
    </>
  );
}
