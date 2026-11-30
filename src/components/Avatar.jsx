const WARNA = ['bg-pramuka-700 text-white', 'bg-gold text-heading', 'bg-scarf text-white', 'bg-[#2e7d32] text-white', 'bg-[#1d6fa5] text-white'];

export const inisial = (nama = '') => nama.trim().split(/\s+/).slice(0, 2).map((k) => k[0] || '').join('').toUpperCase() || '?';

export default function Avatar({ nama = '', className = 'h-10 w-10 text-sm' }) {
  const i = [...nama].reduce((a, c) => a + c.charCodeAt(0), 0) % WARNA.length;
  return <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-white ${WARNA[i]} ${className}`}>{inisial(nama)}</span>;
}
