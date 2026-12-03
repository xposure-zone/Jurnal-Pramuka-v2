'use client';
import { useState } from 'react';
import { Modal } from './ui';
import { STATUS, LABEL, fmtTanggal } from '@/lib/utils';

const URUT = ['hadir', 'sakit', 'izin', 'alpa'];

// Chip jumlah per status. Klik chip yang jumlahnya > 0 untuk melihat nama siswanya.
export default function ChipKehadiran({ data, pertemuan, rombelNama }) {
  const [buka, setBuka] = useState(null);
  if (!pertemuan) return null;
  const absen = data.absen_siswa.filter((a) => a.pertemuan_id === pertemuan.id);
  const nama = (id) => data.siswaMap.get(id)?.nama || 'Siswa';
  const daftar = (st) => absen.filter((a) => a.status === st).map((a) => nama(a.siswa_id)).sort((x, y) => x.localeCompare(y));
  if (!absen.length) return <span className="text-xs text-muted">Absen siswa belum diisi</span>;
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        {URUT.filter((s) => STATUS.includes(s)).map((st) => {
          const n = absen.filter((a) => a.status === st).length;
          const gaya = { color: `var(--st-${st})`, backgroundColor: `color-mix(in srgb, var(--st-${st}) 16%, transparent)` };
          return (
            <button key={st} type="button" disabled={!n} style={gaya} onClick={(e) => { e.stopPropagation(); setBuka(st); }}
              aria-label={`${LABEL[st]} ${n} siswa${n ? ', ketuk untuk melihat nama' : ''}`}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition active:scale-95 ${n ? '' : 'opacity-40'}`}>
              {LABEL[st]} {n}
            </button>
          );
        })}
      </div>
      {buka && (
        <Modal title={`${LABEL[buka]} • ${rombelNama} • ${fmtTanggal(pertemuan.tanggal)}`} onClose={() => setBuka(null)}>
          <ol className="list-decimal space-y-1.5 pl-6 text-sm text-body">
            {daftar(buka).map((n, i) => <li key={`${n}${i}`}>{n}</li>)}
          </ol>
        </Modal>
      )}
    </>
  );
}
