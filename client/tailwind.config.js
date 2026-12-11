/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#161816',
        panel: '#1e211e',
        muted: '#92968e',
        cream: '#f4f0e7',
        amber: '#d8a76a',
        sage: '#83a68a',
        rose: '#c98879',
      },
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        display: ['DM Serif Display', 'serif'],
      },
    },
  },
  plugins: [],
};
