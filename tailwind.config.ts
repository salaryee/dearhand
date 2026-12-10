import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#FAF8F5',
        card: '#FFFFFF',
        ink: '#1A1A1D',
        ink2: '#3F3B38',
        mute: '#78716B',
        faint: '#A9A29A',
        line: '#EAE3D9',
        line2: '#F2ECE3',
        wine: '#6B2C3F',
        'wine-deep': '#54202F',
        'wine-soft': '#F7EDEE',
        'wine-tint': '#FBF6F5',
        gold: '#A9805A',
      },
      fontFamily: {
        sans: ['NotoKR', 'system-ui', 'sans-serif'],
        pen: ['Pen', 'Georgia', 'serif'],
        serif: ['Georgia', '"Times New Roman"', 'serif'],
      },
      borderRadius: {
        card: '18px',
        field: '13px',
        btn: '15px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(26,26,29,.04), 0 10px 26px -18px rgba(26,26,29,.22)',
        paper: '0 6px 14px -8px rgba(60,40,20,.45)',
        cta: '0 8px 18px -12px rgba(107,44,63,.9)',
      },
      letterSpacing: {
        tightish: '-0.012em',
        tighter2: '-0.03em',
      },
    },
  },
  plugins: [],
};

export default config;
