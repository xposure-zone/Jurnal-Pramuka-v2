'use client';
import { jadwalBerlaku } from '@/lib/rekap';
import { HARI } from '@/lib/utils';
import { Field } from './ui';

// Pilih tanggal lalu rombel. Hanya jadwal milik pembina yang berlaku pada tanggal itu.
export default function PilihSesi({ data, tanggal, jadwalId, onChange }) {
  const pilihan = data.jadwal.filter((j) => jadwalBerlaku(j, tanggal, data.libur));
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Tanggal">
        <input type="date" className="input" value={tanggal} max={data.today} onChange={(e) => e.target.value && onChange(e.target.value, '')} />
      </Field>
      <Field label="Rombel (sesuai jadwal)">
        <select className="input" value={jadwalId} onChange={(e) => onChange(tanggal, e.target.value)}>
          <option value="">{pilihan.length ? 'Pilih rombel...' : 'Tidak ada jadwal pada tanggal ini'}</option>
          {pilihan.map((j) => <option key={j.id} value={j.id}>{data.rombelMap.get(j.rombel_id)?.nama} ({j.jam_mulai.slice(0, 5)}-{j.jam_selesai.slice(0, 5)})</option>)}
        </select>
      </Field>
      {data.jadwal.length > 0 && (
        <p className="text-xs text-muted sm:col-span-2">Jadwal Anda: {data.jadwal.filter((j) => !j.berlaku_sampai || j.berlaku_sampai >= data.today).map((j) => `${HARI[j.hari]} ${data.rombelMap.get(j.rombel_id)?.nama}`).join(', ') || '-'}</p>
      )}
    </div>
  );
}
