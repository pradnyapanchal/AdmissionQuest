import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#040d1a',
        card: 'rgba(8,22,42,0.62)',
        accent: '#3d7bff',
        teal: '#35d0c0',
        gold: '#d8b36a',
      },
    },
  },
  plugins: [],
};

export default config;
