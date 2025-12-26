/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      // ========================================================================
      // FONTS
      // ========================================================================
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['DM Sans', 'Source Sans Pro', 'system-ui', 'sans-serif'],
        serif: ['Crimson Pro', 'Source Serif Pro', 'Georgia', 'serif'],
        legal: ['Playfair Display', 'Cormorant Garamond', 'serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },

      // ========================================================================
      // COLORS - Legal Theme
      // ========================================================================
      colors: {
        // Base colors
        background: '#000000',
        card: '#1a1a1a',
        electric: '#0d82da',
        silver: '#c3c3c3',
        white: '#ffffff',

        // Legal Primary Colors
        'legal-primary': '#0d82da',
        'legal-primary-light': '#3d9ae3',
        'legal-primary-dark': '#0a6ab8',
        'legal-primary-hover': '#3d72b4',

        // Legal Gold/Accent Colors
        'legal-gold': '#f0b429',
        'legal-gold-light': '#f5c84c',
        'legal-gold-dark': '#d4a017',
        'legal-accent': '#d4a017',
        'legal-accent-light': '#e6b422',

        // Legal Navy Colors
        'legal-navy': {
          900: '#0f2140',
          800: '#1e4778',
          700: '#3d72b4',
        },

        // Legal Surface Colors
        'legal-surface': '#0a0a0a',
        'legal-surface-light': '#1a1a1a',
        'legal-surface-elevated': '#252525',
        'legal-surface-glass': 'rgba(26, 26, 26, 0.7)',

        // Legal Background Colors
        'legal-bg': {
          primary: '#000000',
          secondary: '#0a0a0a',
          tertiary: '#141414',
          elevated: '#1a1a1a',
        },

        // Legal Text Colors
        'legal-text': {
          primary: '#f9fafb',
          secondary: '#d1d5db',
          muted: '#9ca3af',
          dim: '#6b7280',
        },

        // Legal Status Colors
        'legal-status': {
          active: '#10b981',
          pending: '#f59e0b',
          urgent: '#ef4444',
          completed: '#3b82f6',
          draft: '#6b7280',
          review: '#8b5cf6',
        },

        // Legal Border Colors
        'legal-border': {
          DEFAULT: 'rgba(13, 130, 218, 0.3)',
          light: 'rgba(255, 255, 255, 0.1)',
          primary: '#0d82da',
        },
      },

      // ========================================================================
      // SPACING
      // ========================================================================
      spacing: {
        'legal-xs': '0.5rem',
        'legal-sm': '0.75rem',
        'legal-md': '1rem',
        'legal-lg': '1.5rem',
        'legal-xl': '2rem',
        'legal-2xl': '3rem',
      },

      // ========================================================================
      // BORDER RADIUS
      // ========================================================================
      borderRadius: {
        xl: '1rem',
        '2xl': '1.5rem',
        'legal': '0.75rem',
        'legal-lg': '1rem',
        'legal-xl': '1.25rem',
      },

      // ========================================================================
      // BOX SHADOWS & GLOWS
      // ========================================================================
      boxShadow: {
        'blue': '0 0 8px #0d82da',
        'silver': '0 0 8px #c3c3c3',
        'legal-sm': '0 1px 2px rgba(0, 0, 0, 0.5)',
        'legal-md': '0 4px 6px rgba(0, 0, 0, 0.3)',
        'legal-lg': '0 10px 15px rgba(0, 0, 0, 0.4)',
        'legal-xl': '0 20px 25px rgba(0, 0, 0, 0.25)',
        'legal-glow': '0 0 20px rgba(13, 130, 218, 0.5)',
        'legal-glow-intense': '0 0 30px rgba(13, 130, 218, 0.8)',
        'legal-glow-gold': '0 0 20px rgba(240, 180, 41, 0.4)',
        'legal-glow-gold-intense': '0 0 30px rgba(240, 180, 41, 0.7)',
        'legal-glow-green': '0 0 20px rgba(16, 185, 129, 0.5)',
        'legal-glow-red': '0 0 20px rgba(239, 68, 68, 0.5)',
      },

      // ========================================================================
      // ANIMATIONS
      // ========================================================================
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-in-right': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'slide-in-left': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(13, 130, 218, 0.5)' },
          '50%': { boxShadow: '0 0 30px rgba(13, 130, 218, 0.8)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'fade-in': 'fade-in 0.3s ease-out',
        'slide-in-right': 'slide-in-right 0.3s ease-out',
        'slide-in-left': 'slide-in-left 0.3s ease-out',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
      },

      // ========================================================================
      // Z-INDEX
      // ========================================================================
      zIndex: {
        'legal-base': '1',
        'legal-dropdown': '1000',
        'legal-sticky': '1020',
        'legal-fixed': '1030',
        'legal-modal-backdrop': '1040',
        'legal-modal': '1050',
        'legal-popover': '1060',
        'legal-tooltip': '1070',
      },

      // ========================================================================
      // TRANSITIONS
      // ========================================================================
      transitionDuration: {
        'legal-fast': '150ms',
        'legal-base': '200ms',
        'legal-slow': '300ms',
      },
    },
  },
  plugins: [],
};