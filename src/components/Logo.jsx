// Logo aplikasi (tenda). Bukan lambang resmi Gerakan Pramuka.
// Bentuk tenda harus sama dengan ikon di folder public agar layar pembuka Android menyatu.
export function Tenda() {
  return (
    <svg viewBox="0 0 120 104" className="h-24 w-28" aria-hidden="true">
      <path d="M60 22L46 6M60 22L74 6" stroke="#7a4a21" strokeWidth="5" strokeLinecap="round" />
      <path d="M60 20L110 88H10Z" fill="#7a4a21" stroke="#7a4a21" strokeWidth="5" strokeLinejoin="round" />
      <path d="M60 48L80 88H40Z" fill="#e9a23b" />
      <path d="M6 97h108" stroke="#2b2118" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function Tulisan({ sekolah }) {
  return (
    <>
      <div className="mt-3 whitespace-nowrap text-3xl font-bold leading-none text-heading">Jurnal Pembina</div>
      <div className="mt-2 pl-[0.45em] text-sm font-medium tracking-[0.45em] text-pramuka-700">PRAMUKA</div>
      {sekolah && <div className="mt-3 text-xs text-muted">{sekolah}</div>}
    </>
  );
}

export default function Logo({ sekolah, className = '' }) {
  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      <Tenda />
      <Tulisan sekolah={sekolah} />
    </div>
  );
}
