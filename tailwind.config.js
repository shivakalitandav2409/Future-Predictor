/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/client/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cosmic: {
          950: '#040611',
          900: '#060919',
          800: '#0B1128',
          700: '#131C3A',
          600: '#1D2951',
        },
        gold: {
          300: '#FCE79C',
          400: '#F3D06B',
          500: '#D4AF37',
          600: '#B08D26',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
