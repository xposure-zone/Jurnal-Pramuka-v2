/** @type {import('next').NextConfig} */
// Ekspor statis: `npm run build` menghasilkan folder `out/` berisi file statis
// untuk Cloudflare (tanpa server). Aplikasi ini murni sisi browser + Supabase.
const nextConfig = { reactStrictMode: true, output: 'export' };
export default nextConfig;
