/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#142B4A',
          50: '#F0F4F9',
          100: '#DCE5F0',
          200: '#B9CBE3',
          300: '#8AA9CF',
          400: '#5D82B5',
          500: '#3A5F94',
          600: '#25476F',
          700: '#142B4A',
          800: '#0F2138',
          900: '#0A1728',
        },
        teal: {
          DEFAULT: '#14B8A6',
          50: '#F0FDFA',
          100: '#CCFBF1',
          200: '#99F6E4',
          300: '#5EEAD4',
          400: '#2DD4BF',
          500: '#14B8A6',
          600: '#0D9488',
          700: '#0F766E',
        },
        surface: '#F5F7FA',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20,43,74,0.06), 0 4px 16px rgba(20,43,74,0.06)',
        'card-hover': '0 4px 8px rgba(20,43,74,0.08), 0 12px 32px rgba(20,43,74,0.12)',
        nav: '0 1px 0 rgba(20,43,74,0.06)',
      },
      keyframes: {
        'fade-in': { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } },
        'slide-up': { from: { opacity: 0, transform: 'translateY(16px)' }, to: { opacity: 1, transform: 'none' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        'fade-in': 'fade-in 0.35s ease both',
        'slide-up': 'slide-up 0.45s ease both',
      },
    },
  },
  plugins: [],
};
