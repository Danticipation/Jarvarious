import type { Config } from 'tailwindcss';

export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      borderRadius: {
        // LegalFlow radius scale
        'lf-none': 'var(--lf-radius-none)',
        'lf-sm': 'var(--lf-radius-sm)',
        'lf-md': 'var(--lf-radius-md)',
        'lf-lg': 'var(--lf-radius-lg)',
        'lf-xl': 'var(--lf-radius-xl)',
        'lf-2xl': 'var(--lf-radius-2xl)',
        'lf-3xl': 'var(--lf-radius-3xl)',
        'lf-full': 'var(--lf-radius-full)',

        // Default radius
        lg: 'var(--radius)',
        md: 'calc(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        '2xl': '1rem',
      },
      boxShadow: {
        // LegalFlow shadow scale
        'lf-none': 'var(--lf-shadow-none)',
        'lf-xs': 'var(--lf-shadow-xs)',
        'lf-sm': 'var(--lf-shadow-sm)',
        'lf-md': 'var(--lf-shadow-md)',
        'lf-lg': 'var(--lf-shadow-lg)',
        'lf-xl': 'var(--lf-shadow-xl)',
        'lf-2xl': 'var(--lf-shadow-2xl)',
        'lf-inner': 'var(--lf-shadow-inner)',
      },
      colors: {
        // LegalFlow Design System - References to CSS Custom Properties
        lf: {
          // Brand Colors
          primary: 'var(--lf-primary)',
          'primary-hover': 'var(--lf-primary-hover)',
          'primary-active': 'var(--lf-primary-active)',
          accent: 'var(--lf-accent)',
          'accent-hover': 'var(--lf-accent-hover)',

          // Backgrounds
          bg: 'var(--lf-bg)',
          'bg-secondary': 'var(--lf-bg-secondary)',
          'bg-tertiary': 'var(--lf-bg-tertiary)',

          // Surfaces
          surface: 'var(--lf-surface)',
          'surface-raised': 'var(--lf-surface-raised)',
          'surface-elevated': 'var(--lf-surface-elevated)',
          'surface-hover': 'var(--lf-surface-hover)',
          'surface-input': 'var(--lf-surface-input)',
          'surface-sidebar': 'var(--lf-surface-sidebar)',

          // Text
          text: 'var(--lf-text)',
          'text-secondary': 'var(--lf-text-secondary)',
          'text-muted': 'var(--lf-text-muted)',
          'text-disabled': 'var(--lf-text-disabled)',
          'text-inverse': 'var(--lf-text-inverse)',

          // Borders
          border: 'var(--lf-border)',
          'border-subtle': 'var(--lf-border-subtle)',
          'border-strong': 'var(--lf-border-strong)',
          'border-accent': 'var(--lf-border-accent)',

          // Status
          success: 'var(--lf-success)',
          warning: 'var(--lf-warning)',
          error: 'var(--lf-error)',
          info: 'var(--lf-info)',
        },

        // YoBot Brand Colors
        yobot: {
          blue: '#0d82da',
          'blue-hover': '#0b6ab5',
          black: '#000000',
          white: '#ffffff',
          gray: '#c3c3c3',
        },
        // Legal Module Colors (Unified with legalTheme.ts)
        legal: {
          // Navy Scale (professional authority) - Unified
          navy: {
            50: '#f0f4f8',
            100: '#d9e2ec',
            200: '#bcccdc',
            300: '#9fb3c8',
            400: '#829ab1',
            500: '#627d98',
            600: '#486581',
            700: '#3d72b4',  // Navy light - matches legalTheme
            800: '#1e4778',  // Navy primary - matches legalTheme
            900: '#0f2140',  // Navy dark - matches legalTheme
          },
          // Primary (Navy #1e4778 - professional legal authority)
          primary: {
            DEFAULT: '#1e4778',
            hover: '#3d72b4',
            light: '#3d72b4',
            dark: '#0f2140',
          },
          // Gold Scale (premium features) - Unified
          gold: {
            50: '#fffbea',
            100: '#fff3c4',
            200: '#fce588',
            300: '#fadb5f',
            400: '#e6b422',  // Gold light - matches legalTheme
            DEFAULT: '#d4a017',  // Gold primary - matches legalTheme
            500: '#d4a017',
            600: '#b88815',
            700: '#9c7013',
            800: '#805811',
            900: '#64400f',
          },
          // Status colors
          status: {
            active: '#10b981',
            closed: '#6b7280',
            pending: '#f59e0b',
            urgent: '#ef4444',
            archived: '#4b5563',
          },
          // Risk indicators
          risk: {
            low: '#10b981',
            medium: '#f59e0b',
            high: '#ef4444',
            critical: '#dc2626',
          },
          // Surfaces
          surface: {
            DEFAULT: '#0a0a0a',
            elevated: '#141414',
            glass: 'rgba(26, 26, 26, 0.7)',
            glassDark: 'rgba(10, 10, 10, 0.9)',
            document: '#1e293b',
            modal: 'rgba(0, 0, 0, 0.95)',
          },
          // Text
          text: {
            primary: '#f9fafb',
            secondary: '#d1d5db',
            muted: '#9ca3af',
            legal: '#e5e7eb',
            inverse: '#1f2937',
          },
          // Borders
          border: {
            DEFAULT: 'rgba(212, 160, 23, 0.2)',  // Gold borders - unified
            light: 'rgba(255, 255, 255, 0.1)',
            strong: '#d4a017',  // Gold - unified
            gold: 'rgba(212, 160, 23, 0.3)',
          },
          // Accents
          accent: {
            blue: '#0d82da',
            cyan: '#06b6d4',
            purple: '#a855f7',
            green: '#10b981',
            orange: '#f97316',
            annotation: '#fef3c7',
          },
        },
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))',
        },
        sidebar: {
          DEFAULT: 'hsl(var(--sidebar-background))',
          foreground: 'hsl(var(--sidebar-foreground))',
          primary: 'hsl(var(--sidebar-primary))',
          'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
          accent: 'hsl(var(--sidebar-accent))',
          'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
          border: 'hsl(var(--sidebar-border))',
          ring: 'hsl(var(--sidebar-ring))',
        },
      },
      fontFamily: {
        inter: ['Inter', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Merriweather', 'Georgia', 'serif'],
        display: ['Playfair Display', 'serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      fontSize: {
        'legal-xs': ['0.75rem', { lineHeight: '1.5', letterSpacing: '0.01em' }],
        'legal-sm': ['0.875rem', { lineHeight: '1.6', letterSpacing: '0.005em' }],
        'legal-base': ['1rem', { lineHeight: '1.7' }],
        'legal-lg': ['1.125rem', { lineHeight: '1.7' }],
        'legal-xl': ['1.25rem', { lineHeight: '1.7', fontWeight: '600' }],
        'legal-2xl': ['1.5rem', { lineHeight: '1.6', fontWeight: '600' }],
        'legal-3xl': ['1.875rem', { lineHeight: '1.5', fontWeight: '700' }],
        'legal-4xl': ['2.25rem', { lineHeight: '1.3', fontWeight: '700' }],
        'legal-title': ['2rem', { lineHeight: '1.3', fontWeight: '700' }],
      },
      spacing: {
        // LegalFlow spacing scale (references CSS custom properties)
        'lf-xs': 'var(--lf-space-xs)',
        'lf-sm': 'var(--lf-space-sm)',
        'lf-md': 'var(--lf-space-md)',
        'lf-lg': 'var(--lf-space-lg)',
        'lf-xl': 'var(--lf-space-xl)',
        'lf-2xl': 'var(--lf-space-2xl)',

        // Legacy legal spacing (backwards compatibility)
        'legal-xs': '0.5rem',
        'legal-sm': '0.75rem',
        'legal-md': '1rem',
        'legal-lg': '1.5rem',
        'legal-xl': '2rem',
        'legal-2xl': '3rem',
        'legal-3xl': '4rem',
      },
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
        'fade-out': {
          from: { opacity: '1' },
          to: { opacity: '0' },
        },
        'slide-in-right': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'slide-in-left': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
        'slide-in-up': {
          from: { transform: 'translateY(100%)' },
          to: { transform: 'translateY(0)' },
        },
        'slide-in-down': {
          from: { transform: 'translateY(-100%)' },
          to: { transform: 'translateY(0)' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(13, 130, 218, 0.5)' },
          '50%': { boxShadow: '0 0 30px rgba(13, 130, 218, 0.8)' },
        },
        'pulse-glow-gold': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(240, 180, 41, 0.4)' },
          '50%': { boxShadow: '0 0 30px rgba(240, 180, 41, 0.7)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'spin-slow': {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'fade-in': 'fade-in 0.2s ease-in',
        'fade-out': 'fade-out 0.2s ease-out',
        'slide-in-right': 'slide-in-right 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        'slide-in-left': 'slide-in-left 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        'slide-in-up': 'slide-in-up 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        'slide-in-down': 'slide-in-down 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        'pulse-glow': 'pulse-glow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'pulse-glow-gold': 'pulse-glow-gold 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        shimmer: 'shimmer 1.5s infinite',
        'spin-slow': 'spin-slow 3s linear infinite',
      },
      transitionDuration: {
        'legal-fast': '150ms',
        'legal-base': '200ms',
        'legal-slow': '300ms',
      },
    },
  },
  plugins: [require('tailwindcss-animate'), require('@tailwindcss/typography')],
} satisfies Config;
