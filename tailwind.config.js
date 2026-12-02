/** @type {import('tailwindcss').Config} */
// Warna memakai variabel CSS (lihat globals.css) agar tema terang/gelap bisa berganti
const v = (n) => `rgb(var(--c-${n}) / <alpha-value>)`;
module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      colors: {
        pramuka: { 50: v('p50'), 100: v('p100'), 200: v('p200'), 500: v('p500'), 600: v('p600'), 700: v('p700'), 800: v('p800') },
        canvas: v('canvas'), baris: v('baris'), garis2: v('garis2'), tbaris: v('tbaris'), surface: v('surface'), gold: '#e9a23b', scarf: '#c62828',
        heading: v('heading'), body: v('body'), muted: v('muted'), line: v('line'),
      },
    },
  },
  plugins: [],
};
