/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'purple-900': '#581c87',
        'purple-500': '#a855f7',
        'slate-900': '#0f172a',
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
