'use client';
import { STATUS, LABEL } from '@/lib/utils';

// Urutan ikon: hadir (centang), izin (i), sakit (+), alpa (x)
const WARNA = { hadir: '#008000', izin: '#1584c9', sakit: '#ffa500', alpa: '#f50000' };
const BENTUK = {
  hadir: <path d="M5.5 10.4l3 3 6-6.4" />,
  izin: <path d="M10 9v5.5M10 5.6v.1" />,
  sakit: <path d="M10 5.5v9M5.5 10h9" />,
  alpa: <path d="M6.8 6.8l6.4 6.4M13.2 6.8l-6.4 6.4" />,
};

function Ikon({ status, aktif }) {
  return (
    <svg viewBox="0 0 20 20" className="h-[22px] w-[22px]" aria-hidden="true">
      <circle cx="10" cy="10" r="10" fill={aktif ? WARNA[status] : '#dededa'} className="transition-colors" />
      <g fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">{BENTUK[status]}</g>
    </svg>
  );
}

export default function TabelAbsen({ siswa, isi, onUbah }) {
  return (
    <>
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-body" aria-label="Keterangan ikon">
        {STATUS.map((s) => <li key={s} className="flex items-center gap-1.5"><Ikon status={s} aktif />{LABEL[s]}</li>)}
      </ul>
      <div className="overflow-hidden rounded-t-xl border-b border-[#e3e6ea]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#02579a] text-white">
            <tr>
              <th className="hidden w-32 px-3 py-3 font-semibold sm:table-cell">NIS</th>
              <th className="px-3 py-3 font-semibold">Nama</th>
              <th className="w-px whitespace-nowrap px-2 py-3 font-semibold sm:px-3">Kehadiran</th>
            </tr>
          </thead>
          <tbody>
            {siswa.map((s) => {
              const { status, keterangan } = isi[s.id];
              return (
                <tr key={s.id} className="border-t border-[#e3e6ea] text-[#666b7a] odd:bg-[#f2f2f2] even:bg-white">
                  <td className="hidden px-3 py-2 sm:table-cell">{s.nis}</td>
                  <td className="px-3 py-2">
                    <div className="uppercase">{s.nama}</div>
                    <div className="text-xs sm:hidden">{s.nis}</div>
                    {status && status !== 'hadir' && (
                      <input className="input mt-1 !py-1" aria-label={`Keterangan ${s.nama}`} placeholder="Keterangan (opsional)" value={keterangan} onChange={(e) => onUbah(s.id, { keterangan: e.target.value })} />
                    )}
                  </td>
                  <td className="px-1 py-1 sm:px-2">
                    <div className="flex" role="radiogroup" aria-label={`Kehadiran ${s.nama}`}>
                      {STATUS.map((st) => (
                        // Area sentuh lebih besar daripada ikon agar mudah ditekan di HP
                        <button key={st} type="button" role="radio" aria-checked={status === st} aria-label={LABEL[st]} title={LABEL[st]} onClick={() => onUbah(s.id, { status: st })}
                          className="flex h-9 w-8 items-center justify-center rounded-full transition active:scale-90">
                          <Ikon status={st} aktif={status === st} />
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted" aria-live="polite">
        {STATUS.map((s) => `${LABEL[s]} ${siswa.filter((x) => isi[x.id].status === s).length}`).join(' • ')}
      </p>
    </>
  );
}
