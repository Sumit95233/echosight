/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Syne', 'Space Grotesk', 'sans-serif'],
        sans: ['Space Grotesk', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        obsidian: '#060608',
        carbon: '#0d0d11',
        graphite: '#131319',
        volt: '#c6ff00',
        'volt-dim': '#9ed100',
        coral: '#ff5722',
        mint: '#22f295',
        solar: '#fbbf24',
        crimson: '#ff3b6b',
      },
    },
  },
  plugins: [],
};
