'use client';
import Link from 'next/link';
import { ArrowUp, ArrowDown, ArrowRight, Minus } from 'lucide-react';
import { PERIODE } from '@/lib/dashboard';
import { sapaan, fmtTanggal } from '@/lib/utils';
import Avatar from './Avatar';

export function Sapaan({ nama, today, zona, periode, onPeriode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="hidden items-center gap-4 lg:flex">
        <Avatar nama={nama} className="h-14 w-14 text-lg" />
        <div>
          <h1 className="text-[28px] leading-tight text-muted">{sapaan(zona)}, <span className="font-semibold text-heading">{nama}</span></h1>
          <p className="text-sm text-muted">{fmtTanggal(today)}</p>
        </div>
      </div>
      <div className="grid w-full grid-cols-3 gap-2 lg:flex lg:w-auto" role="group" aria-label="Periode data">
        {PERIODE.map((p) => (
          <button key={p.id} type="button" aria-pressed={periode === p.id} onClick={() => onPeriode(p.id)}
            className={`rounded-lg px-4 py-2 text-xs font-medium shadow-sm transition ${periode === p.id ? 'bg-pramuka-700 text-white' : 'bg-surface text-body hover:bg-pramuka-50'}`}>{p.label}</button>
        ))}
      </div>
    </div>
  );
}

const WARNA = { gold: 'bg-gold text-heading', cokelat: 'bg-pramuka-700 text-white', hijau: 'bg-[#2e7d32] text-white', biru: 'bg-[#1d6fa5] text-white', merah: 'bg-scarf text-white' };

// selisih: angka dibanding periode sebelumnya; naikBuruk membalik warna
export function KartuAngka({ icon: Icon, warna, nilai, label, selisih, naikBuruk, tag, ket }) {
  const Panah = selisih > 0 ? ArrowUp : selisih < 0 ? ArrowDown : Minus;
  const baik = naikBuruk ? selisih < 0 : selisih > 0;
  const gaya = !selisih ? 'bg-stone-100 text-muted' : baik ? 'bg-[#e8f3e9] text-[#256a29]' : 'bg-red-100 text-red-700';
  return (
    <div className="card flex flex-col p-3 md:p-4">
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${WARNA[warna]}`}><Icon size={19} /></span>
        <div className="min-w-0">
          <div className="text-[22px] font-semibold leading-tight text-heading md:text-2xl">{nilai}</div>
          <div className="text-xs leading-snug text-muted">{label}</div>
        </div>
      </div>
      <div className="mt-auto pt-3">
        <div className="flex flex-wrap items-center justify-between gap-1 border-t border-line pt-3">
          {selisih === undefined
            ? <span className="rounded-full bg-pramuka-50 px-2 py-0.5 text-[11px] font-medium text-pramuka-700">{tag}</span>
            : <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${gaya}`} title="Dibanding periode sebelumnya"><Panah size={11} />{selisih > 0 ? `+${selisih}` : selisih}</span>}
          <span className="text-[11px] text-body">{ket}</span>
        </div>
      </div>
    </div>
  );
}

export const LihatSemua = ({ href, teks = 'Lihat semua' }) => (
  <Link href={href} className="mt-3 flex items-center justify-between text-xs font-medium text-pramuka-700">{teks} <ArrowRight size={15} /></Link>
);
