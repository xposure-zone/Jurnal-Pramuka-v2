'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Inbox, X } from 'lucide-react';

export function useData(loader, deps = []) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const ref = useRef(loader);
  ref.current = loader;
  const nomor = useRef(0);
  const reload = useCallback(async () => {
    const n = ++nomor.current;
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const data = await ref.current();
      if (n === nomor.current) setState({ data, error: '', loading: false });
    } catch (e) {
      if (n === nomor.current) setState({ data: null, error: e.message, loading: false });
    }
  }, []);
  useEffect(() => { reload(); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, reload };
}

// Menjalankan aksi simpan/hapus dengan status sibuk dan pesan hasil
export function useAksi() {
  const [busy, setBusy] = useState(false);
  const [pesan, setPesan] = useState(null);
  const jalankan = useCallback(async (fn, sukses) => {
    setBusy(true);
    setPesan(null);
    try {
      await fn();
      if (sukses) setPesan({ ok: true, teks: sukses });
      return true;
    } catch (e) {
      setPesan({ ok: false, teks: e.message });
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, pesan, setPesan, jalankan };
}

export function Pesan({ pesan }) {
  if (!pesan) return null;
  return (
    <div role="status" className={`mb-3 rounded-xl border px-3 py-2 text-sm ${pesan.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
      {pesan.teks}
    </div>
  );
}
export const Loading = () => (
  <div className="animate-pulse space-y-4 py-2" role="progressbar" aria-label="Memuat">
    <div className="grid grid-cols-2 gap-4"><div className="h-24 rounded-2xl bg-surface/70" /><div className="h-24 rounded-2xl bg-surface/70" /></div>
    <div className="h-48 rounded-2xl bg-surface/70" />
  </div>
);
export const Empty = ({ teks = 'Belum ada data' }) => (
  <div className="flex flex-col items-center gap-2 py-8 text-sm text-muted"><Inbox className="text-stone-400" size={32} />{teks}</div>
);
export function Muat({ state, children }) {
  if (state.error) {
    return (
      <div className="card p-4">
        <Pesan pesan={{ ok: false, teks: state.error }} />
        <button type="button" className="btn-soft" onClick={state.reload}>Coba lagi</button>
      </div>
    );
  }
  if (!state.data) return <Loading />;
  return children(state.data);
}

export const Card = ({ title, actions, children, className = '' }) => (
  <section className={`card mb-4 p-4 md:p-5 ${className}`}>
    {(title || actions) && (
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold text-heading md:text-base">{title}</h2>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>
    )}
    {children}
  </section>
);
export const Judul = ({ children, sub }) => (
  <header className="mb-4">
    <h1 className="text-xl font-semibold text-heading md:text-2xl">{children}</h1>
    {sub && <p className="text-sm text-muted">{sub}</p>}
  </header>
);
export const Stat = ({ label, nilai }) => (
  <div className="card p-3">
    <div className="text-[22px] font-semibold text-heading">{nilai}</div>
    <div className="text-xs text-muted">{label}</div>
  </div>
);
const WARNA = {
  hadir: 'bg-[#e8f3e9] text-[#256a29]', izin: 'bg-[#e6f1f8] text-[#17608f]', sakit: 'bg-[#fdf0db] text-[#8a4c00]',
  alpa: 'bg-red-100 text-red-700', ok: 'bg-emerald-100 text-emerald-800', belum: 'bg-red-100 text-red-700', netral: 'bg-pramuka-50 text-body',
};
export const Badge = ({ jenis = 'netral', children }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${WARNA[jenis]}`}>{children}</span>
);

export function Field({ label, children }) {
  return <label className="block text-sm"><span className="mb-1 block font-medium text-body">{label}</span>{children}</label>;
}

export function Input({ field, value, onChange }) {
  const umum = { className: 'input', value: value ?? '', required: field.required, onChange: (e) => onChange(e.target.value) };
  if (field.type === 'select') {
    return (
      <select {...umum}>
        <option value="">{field.kosong || 'Pilih...'}</option>
        {field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  }
  if (field.type === 'textarea') return <textarea rows={3} {...umum} />;
  if (field.type === 'checkbox') {
    return <input type="checkbox" className="h-5 w-5 accent-pramuka-700" checked={!!value} onChange={(e) => onChange(e.target.checked)} />;
  }
  return <input type={field.type || 'text'} step={field.step} placeholder={field.placeholder} autoComplete={field.type === 'password' ? 'new-password' : 'off'} {...umum} />;
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const f = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/40 sm:items-center sm:p-4">
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-surface p-4 shadow-xl sm:rounded-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg p-1 hover:bg-pramuka-50"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// columns: [{ key, label, render? }]
export function Table({ columns, rows, aksi, kosong }) {
  const [batas, setBatas] = useState(50);
  if (!rows.length) return <Empty teks={kosong} />;
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="bg-pramuka-50 text-xs text-muted">
              {columns.map((c) => <th key={c.key} className="whitespace-nowrap px-2 py-2 font-medium first:rounded-l-lg">{c.label}</th>)}
              {aksi && <th className="rounded-r-lg px-2 py-2 font-medium">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, batas).map((r, i) => (
              <tr key={r.id ?? i} className="border-b border-line align-top transition hover:bg-pramuka-50/60">
                {columns.map((c) => <td key={c.key} className="px-2 py-2">{c.render ? c.render(r) : r[c.key] ?? '-'}</td>)}
                {aksi && <td className="px-2 py-1"><div className="flex gap-1">{aksi(r)}</div></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > batas && (
        <button type="button" className="btn-soft mt-3 w-full" onClick={() => setBatas(batas + 100)}>Tampilkan lagi ({rows.length - batas})</button>
      )}
    </>
  );
}

export function Rentang({ dari, sampai, onChange, children }) {
  return (
    <div className="card mb-4 grid grid-cols-2 gap-3 p-3 md:grid-cols-4">
      <Field label="Dari"><input type="date" className="input" value={dari} max={sampai} onChange={(e) => e.target.value && onChange({ dari: e.target.value, sampai })} /></Field>
      <Field label="Sampai"><input type="date" className="input" value={sampai} min={dari} onChange={(e) => e.target.value && onChange({ dari, sampai: e.target.value })} /></Field>
      {children}
    </div>
  );
}
