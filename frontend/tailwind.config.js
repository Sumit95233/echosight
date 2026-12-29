/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Instrument Serif', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        velvet: '#07080d',
        jade: '#34d399',
        champagne: '#fbbf24',
        rosepop: '#fb7185',
        iris: '#a78bfa',
        aqua: '#5eead4',
      },
    },
  },
  plugins: [],
};
