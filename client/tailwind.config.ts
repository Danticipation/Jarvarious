import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "2xl": "1rem",
      },
      colors: {
        // YoBot Brand Colors
        yobot: {
          blue: "#0d82da",
          "blue-hover": "#0b6ab5",
          black: "#000000",
          white: "#ffffff",
          gray: "#c3c3c3",
        },
        // Legal Module Colors
        legal: {
          // Primary (YoBot brand blue)
          primary: {
            DEFAULT: "#0d82da",
            hover: "#0b6ab5",
            light: "#3d9ae3",
            dark: "#0a5a9e",
          },
          // Premium accents (gold/amber)
          gold: {
            DEFAULT: "#f59e0b",
            light: "#fbbf24",
            dark: "#d97706",
            glow: "rgba(245, 158, 11, 0.4)",
          },
          // Status colors
          status: {
            active: "#10b981",      // Green - active matters
            closed: "#6b7280",      // Gray - closed matters
            pending: "#f59e0b",     // Amber - pending
            urgent: "#ef4444",      // Red - urgent deadlines
          },
          // Risk indicators
          risk: {
            low: "#10b981",
            medium: "#f59e0b",
            high: "#ef4444",
            critical: "#dc2626",
          },
          // Surfaces
          surface: {
            DEFAULT: "#1a1a1a",     // Dark surface
            light: "#2a2a2a",       // Elevated surface
            glass: "rgba(26, 26, 26, 0.7)",
            document: "#1e293b",    // Document viewer bg
          },
          // Text
          text: {
            primary: "#f9fafb",
            secondary: "#d1d5db",
            muted: "#9ca3af",
            legal: "#e5e7eb",       // Legal content text
          },
          // Accents
          accent: {
            blue: "#0d82da",
            cyan: "#06b6d4",
            purple: "#a855f7",
            annotation: "#fef3c7",  // Highlight color
          }
        },
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      fontFamily: {
        inter: ["Inter", "sans-serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
        serif: ["Merriweather", "Georgia", "serif"],
        display: ["Playfair Display", "serif"],
        mono: ["JetBrains Mono", "Consolas", "monospace"],
      },
      fontSize: {
        'legal-xs': ['0.75rem', { lineHeight: '1.5' }],
        'legal-sm': ['0.875rem', { lineHeight: '1.6' }],
        'legal-base': ['1rem', { lineHeight: '1.7' }],
        'legal-lg': ['1.125rem', { lineHeight: '1.7' }],
        'legal-xl': ['1.25rem', { lineHeight: '1.7' }],
        'legal-2xl': ['1.5rem', { lineHeight: '1.6' }],
        'legal-title': ['2rem', { lineHeight: '1.3' }],
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate"), require("@tailwindcss/typography")],
} satisfies Config;
