/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#08090b', 900: '#0d0f12', 800: '#14171b', 700: '#1c2025', 600: '#262b32', 500: '#343a43' },
        volt: { 300: '#7db0ff', 400: '#4d92ff', 500: '#2b7bff', 600: '#1a63e6', 700: '#1450b8' },
        mute: { 300: '#c4cad3', 400: '#98a1ae', 500: '#6f7884' },
      },
      fontFamily: {
        sans: ['Inter', 'Roboto', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      boxShadow: { glow: '0 0 0 1px rgba(43,123,255,.5), 0 8px 28px -8px rgba(43,123,255,.55)' },
    },
  },
  plugins: [],
}
