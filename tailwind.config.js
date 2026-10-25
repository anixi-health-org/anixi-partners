/** Brand palette shared with the doctor portal (anixi-portal/tailwind.config.js). */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 3px 0 rgb(0 0 0 / 0.04), 0 1px 2px -1px rgb(0 0 0 / 0.04)',
        card: '0 1px 3px 0 rgb(0 0 0 / 0.05), 0 4px 12px -2px rgb(66 89 80 / 0.08)',
        elevated: '0 4px 6px -1px rgb(0 0 0 / 0.06), 0 10px 24px -4px rgb(66 89 80 / 0.1)',
      },
      colors: {
        'anixi-beige': '#F3F6EA',
        'anixi-page': '#F6FAEB',
        'anixi-green': '#425950',
        'anixi-teal': '#427160',
        'anixi-teal-dark': '#365c4f',
        'anixi-mint': '#eef4f1',
        'anixi-card': '#F5F5F5',
        'anixi-slate': '#f8fafc',
        'anixi-ink': '#344256',
        'anixi-muted': '#65758b',
        'anixi-line': '#e1e7ef',
      },
    },
  },
  plugins: [],
};
