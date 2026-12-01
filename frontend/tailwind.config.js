/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      colors: {
        brand: {
          50: '#f6f4ff', 100: '#ece8fd', 200: '#d9d1fa', 300: '#bfb2f6', 400: '#9e87f2',
          500: '#7c5cf0', 600: '#6544e0', 700: '#5333c4', 800: '#42299b', 900: '#2f1d70',
        },
      },
      boxShadow: { soft: '0 6px 24px -8px rgba(101, 68, 224, 0.15)' },
      keyframes: { fadeIn: { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } } },
      animation: { 'fade-in': 'fadeIn .4s ease-out' },
    },
  },
  plugins: [],
};
