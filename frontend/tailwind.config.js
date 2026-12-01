/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ua: {
          blue: '#0B2545',
          navy: '#133E87',
          lightBlue: '#1D4ED8',
          accent: '#60A5FA',
          gold: '#F59E0B',
          goldDark: '#D97706',
          goldLight: '#FEF3C7',
          cream: '#F8FAFC'
        }
      }
    },
  },
  plugins: [],
}
