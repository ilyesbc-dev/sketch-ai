/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        arena: {
          bg: '#0a1121',
          deep: '#070b14',
          surface: '#0f1629',
          raised: '#141d35',
          purple: '#6a4fe3',
          'purple-light': '#8b73f5',
          royal: '#25005e',
          cyan: '#22d3ee',
          text: '#f1f1f1',
          muted: '#93a0b8',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', '"Cairo"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', '"Cairo"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
