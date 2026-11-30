'use client';
import { Modal } from './ui';

export default function Panduan({ onClose }) {
  return (
    <Modal title="Panduan masuk" onClose={onClose}>
      <div className="space-y-3 text-sm text-body">
        <p><strong>Pembina:</strong> isi username dan password yang diberikan admin.</p>
        <p><strong>Admin:</strong> isi email dan password akun admin. Aplikasi mengenali peran secara otomatis.</p>
        <p><strong>Belum punya akun?</strong> Tidak ada pendaftaran mandiri. Minta admin membuatkan akun.</p>
        <p><strong>Pasang di HP:</strong> di Android buka dengan Chrome, pilih menu ⋮ lalu Tambahkan ke layar utama. Di iPhone buka dengan Safari, pilih Bagikan lalu Add to Home Screen.</p>
      </div>
    </Modal>
  );
}
