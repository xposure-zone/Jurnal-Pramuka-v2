'use client';
import { useEffect, useState } from 'react';
import { infoPublik } from './db';

export default function useSekolah() {
  const [info, setInfo] = useState({ nama: '', error: '', pemeliharaan: false, pesan: '' });
  useEffect(() => {
    let hidup = true;
    infoPublik()
      .then((i) => hidup && setInfo({ nama: i?.nama_sekolah || '', error: '', pemeliharaan: !!i?.pemeliharaan, pesan: i?.pesan_pemeliharaan || '' }))
      .catch((e) => hidup && setInfo({ nama: '', error: e.message, pemeliharaan: false, pesan: '' }));
    return () => { hidup = false; };
  }, []);
  return info;
}
