import { Paperclip, ExternalLink } from 'lucide-react';
import { urlFile } from '@/lib/db';
import { urlAman } from '@/lib/utils';

export default function Lampiran({ materi }) {
  const file = urlFile(materi.file_path);
  return (
    <div className="flex flex-wrap gap-2">
      {file && <a className="btn-soft" href={file} target="_blank" rel="noopener noreferrer"><Paperclip size={16} /> {materi.file_nama || 'Buka file'}</a>}
      {urlAman(materi.tautan) && <a className="btn-soft" href={materi.tautan} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} /> Buka tautan</a>}
    </div>
  );
}
