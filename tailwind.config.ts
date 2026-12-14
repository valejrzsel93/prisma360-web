import type { Config } from 'tailwindcss';

// Tokens recuperados del CSS publicado de https://prisma360-soluciones.netlify.app/
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        grafito: '#0d0d0d',
        naranja: { DEFAULT: '#ff7a00', 600: '#e86f00', 700: '#b34f00' },
        turquesa: { DEFAULT: '#00b3b8', 700: '#00777b' },
        violeta: { DEFAULT: '#7a3fff', 700: '#5b22d6' },
        gris: { 100: '#f5f5f4' },
      },
      fontFamily: {
        sans: ['var(--font-montserrat)', 'system-ui', 'sans-serif'],
        display: ['var(--font-montserrat)', 'sans-serif'],
      },
      boxShadow: { elevada: '0 10px 30px hsla(0,0%,5%,.14)' },
    },
  },
  plugins: [],
};
export default config;
