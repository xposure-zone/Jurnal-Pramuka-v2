'use client';
import { useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { useData, useAksi, Muat, Card, Judul, Field, Input, Pesan } from '@/components/ui';
import { db } from '@/lib/db';
import { pengaturanAktif } from '@/lib/admin';
import { ZONA } from '@/lib/utils';

const FIELDS = [
  { key: 'nama_sekolah', label: 'Nama sekolah', required: true },
  { key: 'tahun_ajaran', label: 'Tahun ajaran', placeholder: '2026/2027' },
  { key: 'zona_waktu', label: 'Zona waktu', type: 'select', required: true, options: ZONA },
  { key: 'latitude', label: 'Latitude titik latihan', type: 'number', step: 'any' },
  { key: 'longitude', label: 'Longitude titik latihan', type: 'number', step: 'any' },
  { key: 'radius_meter', label: 'Radius ceklok (meter, 10-5000)', type: 'number', required: true },
  { key: 'ceklok_buka_menit', label: 'Ceklok datang dibuka sebelum jadwal mulai (menit, 0-240)', type: 'number', required: true },
  { key: 'ceklok_pulang_awal_menit', label: 'Ceklok pulang boleh sebelum jadwal selesai (menit, 0-120)', type: 'number', required: true },
  { key: 'ceklok_batas_pulang_menit', label: 'Ceklok pulang ditutup setelah jadwal selesai (menit, 0-720)', type: 'number', required: true },
];

function FormPengaturan({ awal, onDone }) {
  const [f, setF] = useState(awal);
  const { busy, pesan, jalankan } = useAksi();
  const lokasi = () => jalankan(() => new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('Perangkat tidak mendukung GPS.')); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { setF((s) => ({ ...s, latitude: p.coords.latitude.toFixed(6), longitude: p.coords.longitude.toFixed(6) })); resolve(); },
      () => reject(new Error('Lokasi tidak didapat. Izinkan akses lokasi atau isi manual.')),
      { enableHighAccuracy: true, timeout: 20000 },
    );
  }), 'Lokasi terisi. Klik Simpan untuk menerapkan.');
  const simpan = (e) => {
    e.preventDefault();
    jalankan(async () => {
      const angka = (v) => (v === '' || v == null ? null : Number(v));
      const lat = angka(f.latitude); const lng = angka(f.longitude); const radius = Number(f.radius_meter);
      if ((lat == null) !== (lng == null)) throw new Error('Latitude dan longitude harus diisi berpasangan.');
      if (lat != null && (Math.abs(lat) > 90 || Math.abs(lng) > 180)) throw new Error('Koordinat tidak valid.');
      if (!(radius >= 10 && radius <= 5000)) throw new Error('Radius harus 10 sampai 5000 meter.');
      const menit = {};
      for (const [k, maks] of [['ceklok_buka_menit', 240], ['ceklok_pulang_awal_menit', 120], ['ceklok_batas_pulang_menit', 720]]) {
        const n = Number(f[k]);
        if (f[k] === '' || f[k] == null || !Number.isInteger(n) || n < 0 || n > maks) throw new Error(`Batas waktu ceklok harus bilangan bulat 0 sampai ${maks} menit.`);
        menit[k] = n;
      }
      await db.update('pengaturan', 1, { ...menit, nama_sekolah: f.nama_sekolah.trim(), tahun_ajaran: f.tahun_ajaran || '', zona_waktu: f.zona_waktu, latitude: lat, longitude: lng, radius_meter: Math.round(radius) });
      await onDone();
    }, 'Pengaturan tersimpan.');
  };
  return (
    <Card>
      <form onSubmit={simpan} className="space-y-3">
        {FIELDS.map((x) => <Field key={x.key} label={x.label}><Input field={x} value={f[x.key]} onChange={(v) => setF((s) => ({ ...s, [x.key]: v }))} /></Field>)}
        <button type="button" className="btn-soft w-full" onClick={lokasi} disabled={busy}><LocateFixed size={16} /> Gunakan lokasi saya sekarang</button>
        <Pesan pesan={pesan} />
        <button className="btn-primary w-full" disabled={busy}>Simpan</button>
      </form>
    </Card>
  );
}

export default function Pengaturan() {
  const state = useData(pengaturanAktif);
  return (
    <>
      <Judul sub="Identitas sekolah dan aturan ceklok">Pengaturan</Judul>
      <Muat state={state}>{(g) => <FormPengaturan awal={g} onDone={state.reload} />}</Muat>
    </>
  );
}
