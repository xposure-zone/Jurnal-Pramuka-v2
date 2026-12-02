'use client';
import { useEffect, useState } from 'react';
import { Smartphone, Sun, Moon } from 'lucide-react';

const PILIHAN = [
  { id: 'sistem', label: 'Sistem', icon: Smartphone },
  { id: 'terang', label: 'Terang', icon: Sun },
  { id: 'gelap', label: 'Gelap', icon: Moon },
];

// Skrip yang sama dijalankan sebelum halaman tampil (layout.js) agar tidak berkedip
export const SKRIP_TEMA = `(function(){try{var d=document.documentElement,m=window.matchMedia('(prefers-color-scheme: dark)');function t(){var p='sistem';try{p=localStorage.getItem('tema')||'sistem'}catch(e){}var g=p==='gelap'||(p==='sistem'&&m.matches);d.setAttribute('data-tema',g?'gelap':'terang');d.setAttribute('data-pilih',p);var c=document.querySelector('meta[name=theme-color]');if(c&&window.innerWidth<1024)c.setAttribute('content',g?'#1a110a':'#4e2e14')}window.__tema=t;t();m.addEventListener&&m.addEventListener('change',t)}catch(e){}})();`;

export default function PilihTema() {
  const [pilih, setPilih] = useState('sistem');
  useEffect(() => { setPilih(document.documentElement.getAttribute('data-pilih') || 'sistem'); }, []);
  const ganti = (id) => {
    try { localStorage.setItem('tema', id); } catch { /* penyimpanan diblokir: tema hanya berlaku sementara */ }
    document.documentElement.setAttribute('data-pilih', id);
    window.__tema?.();
    setPilih(id);
  };
  return (
    <div role="radiogroup" aria-label="Tema tampilan" className="grid grid-cols-3 gap-1 rounded-xl bg-pramuka-50 p-1">
      {PILIHAN.map(({ id, label, icon: Icon }) => (
        <button key={id} type="button" role="radio" aria-checked={pilih === id} onClick={() => ganti(id)}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${pilih === id ? 'bg-pramuka-700 text-white' : 'text-body'}`}>
          <Icon size={14} />{label}
        </button>
      ))}
    </div>
  );
}
