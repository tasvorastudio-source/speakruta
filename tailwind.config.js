/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Colores que cambian con el modo claro/oscuro (variables CSS en index.css)
        bg: 'rgb(var(--bg) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        soft: 'rgb(var(--soft) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        primary: {
          DEFAULT: 'rgb(var(--primary) / <alpha-value>)',
          deep: 'rgb(var(--primary-deep) / <alpha-value>)',
        },
        // Acentos de marca
        coral: '#FF5A5F',
        mint: '#12C99B',
        sun: '#FFB627',
        sky: '#2BA8FF',
        berry: '#E8336D',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 10px 30px -14px rgba(91, 61, 245, 0.28)',
        pop: '0 18px 40px -12px rgba(91, 61, 245, 0.45)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: 0, transform: 'translateY(14px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        pulseRing: {
          '0%': { transform: 'scale(1)', opacity: 0.55 },
          '100%': { transform: 'scale(1.9)', opacity: 0 },
        },
        pop: {
          '0%': { transform: 'scale(0.9)', opacity: 0 },
          '100%': { transform: 'scale(1)', opacity: 1 },
        },
        fall: {
          '0%': { transform: 'translateY(-10vh) rotate(0deg)', opacity: 1 },
          '100%': { transform: 'translateY(100vh) rotate(540deg)', opacity: 0 },
        },
      },
      animation: {
        'fade-up': 'fadeUp .45s ease-out both',
        'pulse-ring': 'pulseRing 1.4s ease-out infinite',
        pop: 'pop .3s ease-out both',
        fall: 'fall 2.4s ease-in forwards',
      },
    },
  },
  plugins: [],
};
