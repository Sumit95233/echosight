/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Bricolage Grotesque', 'DM Sans', 'system-ui', 'sans-serif'],
        sans: ['DM Sans', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        obsidian: '#0B0A09',
        espresso: '#12100E',
        ivory: '#FAF6F0',
        taupe: '#A8A095',
        gold: '#E8B86D',
        champagne: '#F5D799',
        copper: '#C87D32',
        pos: '#2DD4A0',
        neg: '#F43F5E',
      },
    },
  },
  plugins: [],
};
