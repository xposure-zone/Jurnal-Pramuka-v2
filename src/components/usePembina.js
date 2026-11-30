'use client';
import { useData } from './ui';
import { pembinaApi } from '@/lib/pembinaApi';
import { hariIni, petakan } from '@/lib/utils';

export default function usePembina() {
  return useData(async () => {
    const d = await pembinaApi('pembina_data');
    const zona = d.pengaturan.zona_waktu;
    return { ...d, zona, today: hariIni(zona), rombelMap: petakan(d.rombel), siswaMap: petakan(d.siswa) };
  });
}
