'use client';
import { Home, MapPin, Users, NotebookPen, BookOpen, History, UserCircle } from 'lucide-react';
import AppShell from '@/components/AppShell';

const menu = [
  { href: '/pembina', label: 'Beranda', icon: Home },
  { href: '/pembina/ceklok', label: 'Ceklok', icon: MapPin },
  { href: '/pembina/absen-siswa', label: 'Absen Siswa', short: 'Absen', icon: Users },
  { href: '/pembina/jurnal', label: 'Jurnal', icon: NotebookPen },
  { href: '/pembina/materi', label: 'Materi', icon: BookOpen },
  { href: '/pembina/riwayat', label: 'Riwayat', icon: History },
  { href: '/pembina/profil', label: 'Profil', icon: UserCircle },
];

export default function Layout({ children }) {
  return <AppShell role="pembina" menu={menu}>{children}</AppShell>;
}
