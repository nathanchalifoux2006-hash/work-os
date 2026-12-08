/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      colors: {
        encre: 'var(--texte)',
        gris: 'var(--texte2)',
        accent: 'var(--accent)'
      }
    }
  },
  plugins: []
}
