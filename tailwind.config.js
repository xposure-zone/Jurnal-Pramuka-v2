/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      colors: {
        pramuka: { 50: '#f6ede2', 100: '#f1e8d8', 200: '#e2ceb3', 500: '#a0703f', 600: '#8b5a2b', 700: '#7a4a21', 800: '#4e2e14' },
        canvas: '#f1e8d8', gold: '#e9a23b', scarf: '#c62828',
        heading: '#2b2118', body: '#4a3f35', muted: '#756758', line: '#eae1d3',
      },
    },
  },
  plugins: [],
};
