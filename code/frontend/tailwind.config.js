/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        bg: '#F8FAFC',
        surface: '#FFFFFF',
        border: '#E2E8F0',
        primary: {
          DEFAULT: '#0D9488',
          dark: '#0B7A70',
          light: '#CCFBF1',
          container: '#E6FFFB',
        },
        secondary: {
          DEFAULT: '#0284C7',
          light: '#E0F2FE',
        },
        ink: {
          DEFAULT: '#0D1C2E',
          variant: '#3D4947',
          muted: '#64748B',
        },
        success: {
          DEFAULT: '#16A34A',
          bg: '#DCFCE7',
          text: '#15803D',
        },
        warning: {
          DEFAULT: '#D97706',
          bg: '#FEF3C7',
          text: '#B45309',
        },
        danger: {
          DEFAULT: '#DC2626',
          bg: '#FEE2E2',
          text: '#B91C1C',
        },
      },
      borderRadius: {
        card: '1.5rem',
        control: '0.5rem',
      },
      boxShadow: {
        soft: '0px 4px 12px rgba(0,0,0,0.05)',
        modal: '0px 20px 25px rgba(0,0,0,0.1)',
      },
    },
  },
  plugins: [],
}
