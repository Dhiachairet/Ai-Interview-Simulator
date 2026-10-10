/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Neutral near-black surfaces with an emerald brand accent. Status colours
      // (amber, coral) and the secondary blue (sky) stay muted so emerald leads.
      colors: {
        background: '#0b0b0c',
        surface: {
          DEFAULT: '#141416',
          2: '#1a1a1d',
          3: '#232327',
        },
        foreground: '#ededed',
        muted: '#a1a1aa',
        subtle: '#71717a',
        faint: '#52525b',
        line: {
          DEFAULT: 'rgb(255 255 255 / 0.08)',
          strong: 'rgb(255 255 255 / 0.14)',
        },
        accent: {
          DEFAULT: '#3ecf8e',
          strong: '#24b47e',
          foreground: '#03150d',
        },
        sky: {
          DEFAULT: '#60a5fa',
        },
        good: {
          DEFAULT: '#3ecf8e',
        },
        coral: {
          DEFAULT: '#f87171',
        },
        amber: {
          DEFAULT: '#fbbf24',
        },
      },
      fontFamily: {
        display: ['Sora', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'inner-hi': 'inset 0 1px 0 rgba(255, 255, 255, 0.04)',
        float: '0 24px 48px -16px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.08)',
        glow: '0 0 0 1px rgba(62, 207, 142, 0.35), 0 8px 30px -6px rgba(62, 207, 142, 0.45)',
        'accent-ring': '0 0 0 4px rgba(62, 207, 142, 0.18)',
      },
      keyframes: {
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
        'voice-bar': {
          '0%, 100%': { transform: 'scaleY(0.35)' },
          '50%': { transform: 'scaleY(1)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.92)', opacity: '0.6' },
          '100%': { transform: 'scale(1.55)', opacity: '0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        marquee: 'marquee 45s linear infinite',
        'voice-bar': 'voice-bar 0.9s ease-in-out infinite',
        'pulse-ring': 'pulse-ring 1.8s ease-out infinite',
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
