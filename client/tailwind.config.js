/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans:    ['Urbanist', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        // Display voice: ultra-condensed broadcast grotesque. Page titles,
        // wordmark, champion moments ONLY - never UI labels, buttons, or data.
        display: ['Anton', 'Urbanist', 'system-ui', 'sans-serif'],
        body:    ['Urbanist', 'system-ui', '-apple-system', 'sans-serif'],
        mono:    ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      colors: {
        // Background scale
        'wc-bg': {
          primary:  '#0a0a0f',
          secondary: '#12121c',
          elevated: '#1a1a2e',
          glass:    'rgba(18,18,28,0.65)',
        },
        // Accents
        'wc-accent': {
          gold:  '#d4af37',
          cyan:  '#00f0ff',
          rose:  '#ff2e63',
        },
        // Text
        'wc-text': {
          primary:   '#ffffff',
          secondary: '#a0a0b0',
          muted:     '#6b6b7b',
        },
        // Legacy aliases kept for components that haven't migrated yet
        bg: {
          deepest:  '#0a0a0f',
          surface:  '#12121c',
          elevated: '#1a1a2e',
        },
        border: {
          DEFAULT: 'rgba(255,255,255,0.08)',
          bright:  'rgba(255,255,255,0.18)',
        },
        accent: {
          gold: '#d4af37',
          glow: '#f0e68c',
          red:  '#ff2e63',
          cyan: '#00f0ff',
        },
        text: {
          primary:   '#ffffff',
          secondary: '#a0a0b0',
          muted:     '#6b6b7b',
          dim:       '#4a4a5a',
        },
      },
      borderRadius: {
        glass:    '16px',
        'glass-lg': '24px',
      },
      boxShadow: {
        glass:      '0 8px 32px 0 rgba(0,0,0,0.37)',
        'glass-lg': '0 12px 40px 0 rgba(0,0,0,0.5)',
        gold:       '0 0 20px rgba(212,175,55,0.3)',
        'gold-lg':  '0 0 40px rgba(212,175,55,0.4)',
        cyan:       '0 0 20px rgba(0,240,255,0.3)',
        card:       '0 4px 20px rgba(0,0,0,0.4)',
        'card-hover': '0 12px 40px rgba(0,0,0,0.6)',
      },
      animation: {
        'mesh-move':     'meshMove 20s ease infinite',
        'gold-shimmer':  'goldShimmer 2s linear infinite',
        'digit-flip':    'digitFlip 0.3s ease-out',
        'fade-up':       'fadeUp 0.4s ease-out',
      },
      keyframes: {
        meshMove: {
          '0%':   { backgroundPosition: '0% 50%' },
          '50%':  { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        goldShimmer: {
          '0%':   { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        digitFlip: {
          '0%':   { transform: 'perspective(400px) rotateX(-90deg)', opacity: '0' },
          '100%': { transform: 'perspective(400px) rotateX(0deg)', opacity: '1' },
        },
        fadeUp: {
          '0%':   { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
