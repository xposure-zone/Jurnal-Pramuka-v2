'use client';
import { useEffect, useRef, useState } from 'react';
import { STATUS, LABEL } from '@/lib/utils';
import { Empty } from './ui';

export const WARNA_STATUS = { hadir: 'var(--st-hadir)', izin: 'var(--st-izin)', sakit: 'var(--st-sakit)', alpa: 'var(--st-alpa)' };

export function Donat({ data }) {
  const [pilih, setPilih] = useState(null);
  const total = STATUS.reduce((a, s) => a + data[s], 0);
  if (!total) return <Empty />;
  const R = 70; const K = 2 * Math.PI * R;
  let jalan = 0;
  const bagian = STATUS.filter((s) => data[s]).map((s) => {
    const panjang = (data[s] / total) * K;
    const hasil = { s, panjang, mulai: jalan };
    jalan += panjang;
    return hasil;
  });
  const pct = (s) => Math.round((data[s] / total) * 100);
  const tengah = pilih && data[pilih] ? pilih : 'hadir';
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <svg viewBox="0 0 180 180" className="h-44 w-44" role="img" aria-label={STATUS.map((s) => `${LABEL[s]} ${pct(s)}%`).join(', ')}>
        <g transform="rotate(-90 90 90)">
          {bagian.map((b) => (
            <circle key={b.s} cx="90" cy="90" r={R} fill="none" stroke={WARNA_STATUS[b.s]} strokeWidth={pilih === b.s ? 30 : 24}
              strokeDasharray={`${Math.max(b.panjang - (bagian.length > 1 ? 3 : 0), 1)} ${K}`} strokeDashoffset={-b.mulai}
              className="cursor-pointer transition-all" onMouseEnter={() => setPilih(b.s)} onMouseLeave={() => setPilih(null)} onClick={() => setPilih(b.s)} />
          ))}
        </g>
        <text x="90" y="90" textAnchor="middle" fontSize="26" fontWeight="600" className="fill-heading">{pct(tengah)}%</text>
        <text x="90" y="110" textAnchor="middle" fontSize="12" className="fill-muted">{LABEL[tengah]}</text>
      </svg>
      <ul className="min-w-36 space-y-2">
        {STATUS.map((s) => (
          <li key={s}>
            <button type="button" className="flex w-full items-center gap-2 text-sm" onClick={() => setPilih(s)} onMouseEnter={() => setPilih(s)} onMouseLeave={() => setPilih(null)}>
              <span className="h-3 w-3 rounded-full" style={{ background: WARNA_STATUS[s] }} />
              <span className="flex-1 text-left">{LABEL[s]}</span>
              <span className="font-semibold text-heading">{data[s]}</span>
              <span className="w-10 text-right text-xs text-muted">{pct(s)}%</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// seri: [{ nama, data: (number|null)[], warna, putus }], nilai dalam persen
export function GrafikGaris({ label, seri }) {
  const ref = useRef(null);
  const [w, setW] = useState(600);
  const [aktif, setAktif] = useState(null);
  const kosong = seri.every((s) => s.data.every((v) => v == null));
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [kosong]);
  if (kosong) return <Empty />;

  const H = 230; const kiri = 40; const kanan = 14; const atas = 12; const bawah = 26;
  const lebar = (w - kiri - kanan) / label.length;
  const x = (i) => kiri + lebar * (i + 0.5);
  const y = (v) => atas + (1 - v / 100) * (H - atas - bawah);
  const lompat = Math.max(1, Math.ceil(label.length / Math.floor((w - kiri) / 46)));
  // Lengkung dengan tangen datar: tidak pernah melewati nilai asli. Titik tanpa data dilewati.
  const jalur = (data) => {
    const t = data.map((v, i) => (v == null ? null : [x(i), y(v)])).filter(Boolean);
    return t.map(([a, b], i) => {
      if (!i) return `M${a},${b}`;
      const [px, py] = t[i - 1]; const m = (px + a) / 2;
      return `C${m},${py} ${m},${b} ${a},${b}`;
    }).join(' ');
  };

  return (
    <div ref={ref}>
      <div className="mb-2 flex flex-wrap gap-4 text-xs text-body">
        {seri.map((s) => (
          <span key={s.nama} className="flex items-center gap-2">
            <svg width="22" height="4"><line x1="0" y1="2" x2="22" y2="2" stroke={s.warna} strokeWidth="3" strokeDasharray={s.putus ? '5 4' : undefined} /></svg>{s.nama}
          </span>
        ))}
      </div>
      <svg width={w} height={H} className="block max-w-full" role="img" aria-label={seri.map((s) => s.nama).join(' dan ')} onMouseLeave={() => setAktif(null)}>
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={kiri} x2={w - kanan} y1={y(v)} y2={y(v)} className="stroke-line" />
            <text x={kiri - 8} y={y(v) + 4} textAnchor="end" fontSize="11" className="fill-muted">{v}%</text>
          </g>
        ))}
        {label.map((l, i) => (i % lompat === 0 ? <text key={`${l}${i}`} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" className="fill-muted">{l}</text> : null))}
        {aktif != null && <line x1={x(aktif)} x2={x(aktif)} y1={atas} y2={H - bawah} stroke="var(--seri-garis)" strokeDasharray="3 3" />}
        {seri.map((s) => (
          <g key={s.nama}>
            <path d={jalur(s.data)} fill="none" stroke={s.warna} strokeWidth={s.putus ? 2 : 3} strokeDasharray={s.putus ? '6 5' : undefined} strokeLinecap="round" />
            {s.data.map((v, i) => (v == null ? null : <circle key={i} cx={x(i)} cy={y(v)} r={aktif === i ? 5 : 3} className="fill-surface" stroke={s.warna} strokeWidth="2" />))}
          </g>
        ))}
        {label.map((l, i) => <rect key={`h${i}`} x={kiri + lebar * i} y="0" width={lebar} height={H} fill="transparent" onMouseEnter={() => setAktif(i)} onClick={() => setAktif(i)} />)}
      </svg>
      <p className="mt-1 min-h-5 text-center text-xs text-body" aria-live="polite">
        {aktif == null ? 'Sentuh atau arahkan ke grafik untuk melihat nilai' : <><strong>{label[aktif]}</strong>: {seri.map((s) => `${s.nama} ${s.data[aktif] == null ? 'tidak ada data' : `${s.data[aktif]}%`}`).join(' • ')}</>}
      </p>
    </div>
  );
}
