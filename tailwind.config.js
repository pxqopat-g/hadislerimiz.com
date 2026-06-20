/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  safelist: [
    {
      pattern:
        /^cal-ev-(bg|text|dot)-(kandil|bayram|arefe|ramazan|three-months|new-year|ashura|default)$/,
    },
    'cal-ev-dot',
    'cal-ev-legend',
  ],
  theme: {
    extend: {
      fontFamily: {
        islamic: ['Noto Naskh Arabic', 'serif'],
        baskerville: ['Libre Baskerville', 'Baskerville', 'Baskerville Old Face', 'Hoefler Text', 'Garamond', 'serif'],
        quran: ['Uthmanic Hafs', 'Traditional Arabic', 'serif'],
        allura: ['Allura', 'cursive'],
      },
      lineHeight: {
        quran: '2.5',
      },
      keyframes: {
        'ken-burns': {
          '0%':   { transform: 'scale(1) translate(0, 0)' },
          '50%':  { transform: 'scale(1.06) translate(-1%, 1%)' },
          '100%': { transform: 'scale(1) translate(0, 0)' },
        },
        'light-sweep': {
          '0%':   { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '300% center' },
        },
        'aurora': {
          '0%, 100%': { transform: 'translate(0%, 0%) scale(1)', opacity: '0.55' },
          '25%':      { transform: 'translate(6%, -4%) scale(1.15)', opacity: '0.75' },
          '50%':      { transform: 'translate(-4%, 6%) scale(1.08)', opacity: '0.6' },
          '75%':      { transform: 'translate(-6%, -3%) scale(1.12)', opacity: '0.7' },
        },
        'aurora-slow': {
          '0%, 100%': { transform: 'translate(0%, 0%) scale(1.1)', opacity: '0.4' },
          '33%':      { transform: 'translate(-7%, 5%) scale(1.2)', opacity: '0.55' },
          '66%':      { transform: 'translate(5%, -6%) scale(1.05)', opacity: '0.5' },
        },
        'float-orb': {
          '0%, 100%': { transform: 'translateY(0) translateX(0)' },
          '50%':      { transform: 'translateY(-24px) translateX(12px)' },
        },
        'shimmer-line': {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'ken-burns':    'ken-burns 18s ease-in-out infinite',
        'light-sweep':  'light-sweep 2.4s ease-out forwards',
        'aurora':       'aurora 14s ease-in-out infinite',
        'aurora-slow':  'aurora-slow 22s ease-in-out infinite',
        'float-orb':    'float-orb 9s ease-in-out infinite',
        'shimmer-line': 'shimmer-line 6s linear infinite',
      },
    },
  },
  plugins: [],
};
