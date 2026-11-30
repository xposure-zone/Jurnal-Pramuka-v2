
export default function PreviewBanner() {
  if (process.env.NEXT_PUBLIC_IS_PREVIEW !== 'true') return null;
  return (
    <div className="relative z-10 bg-amber-300 px-3 py-1 md:pl-64 text-center text-xs font-semibold text-amber-950">
      Mode Preview Aktif: data contoh tersimpan di memori dan hilang saat halaman dimuat ulang
    </div>
  );
}
