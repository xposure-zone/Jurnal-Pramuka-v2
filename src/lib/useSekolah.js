'use client';
import { useEffect, useState } from 'react';
import { infoPublik } from './db';

export default function useSekolah() {
  const [info, setInfo] = useState({ nama: '', error: '' });
  useEffect(() => {
    let hidup = true;
    infoPublik()
      .then((i) => hidup && setInfo({ nama: i?.nama_sekolah || '', error: '' }))
      .catch((e) => hidup && setInfo({ nama: '', error: e.message }));
    return () => { hidup = false; };
  }, []);
  return info;
}
