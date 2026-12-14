/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        zzz: {
          bg: '#0d0e12',
          panel: '#16181f',
          lime: '#d8fa00',
          cyan: '#00d4ff',
          purple: '#b845ff',
          gold: '#ffb800',
          crimson: '#ff2a55',
        },
      },
      fontFamily: {
        display: ['"Russo One"', '"Chakra Petch"', 'sans-serif'],
        tech: ['"Chakra Petch"', '"Plus Jakarta Sans"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
