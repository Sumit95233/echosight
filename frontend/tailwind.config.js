/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        obsidian: '#09090B',
        surface: '#111113',
        surfaceHover: '#18181B',
        positive: '#10B981',
        neutralTone: '#F59E0B',
        negative: '#F43F5E',
      },
    },
  },
  plugins: [],
};
