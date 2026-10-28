import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1360px",
      },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-poppins)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        "clay-sm": "16px",
        "clay-md": "22px",
        "clay-lg": "28px",
        "clay-xl": "34px",
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        semantic: {
          expense: "hsl(var(--semantic-expense))",
          "expense-fg": "hsl(var(--semantic-expense-fg))",
          income: "hsl(var(--semantic-income))",
          "income-fg": "hsl(var(--semantic-income-fg))",
          lent: "hsl(var(--semantic-lent))",
          "lent-fg": "hsl(var(--semantic-lent-fg))",
          borrowed: "hsl(var(--semantic-borrowed))",
          "borrowed-fg": "hsl(var(--semantic-borrowed-fg))",
        },
        pastel: {
          lavender: "#B8B5FF",
          mint: "#7CE495",
          peach: "#FFB396",
          sky: "#8BD3DD",
          coral: "#FF8E8E",
        },
      },
      boxShadow: {
        // Claymorphism shadows (Dark mode)
        "clay-card": "8px 8px 20px rgba(0, 0, 0, 0.45), -6px -6px 16px rgba(255, 255, 255, 0.04), inset 1px 1px 2px rgba(255, 255, 255, 0.08)",
        "clay-card-hover": "10px 10px 24px rgba(0, 0, 0, 0.5), -7px -7px 18px rgba(255, 255, 255, 0.06), inset 1px 1px 2px rgba(255, 255, 255, 0.12)",
        "clay-btn": "5px 5px 12px rgba(0, 0, 0, 0.4), -3px -3px 8px rgba(255, 255, 255, 0.05), inset 1px 1px 1px rgba(255, 255, 255, 0.15)",
        "clay-btn-pressed": "inset 3px 3px 6px rgba(0, 0, 0, 0.6), inset -2px -2px 5px rgba(255, 255, 255, 0.05)",
        "clay-input": "inset 3px 3px 6px rgba(0, 0, 0, 0.55), inset -2px -2px 4px rgba(255, 255, 255, 0.04)",
        
        // Glassmorphism shadows (Light mode)
        "glass-card": "0 8px 32px 0 rgba(31, 38, 135, 0.07), 0 1px 2px 0 rgba(0, 0, 0, 0.02)",
        "glass-card-hover": "0 14px 40px 0 rgba(31, 38, 135, 0.12), 0 2px 4px 0 rgba(0, 0, 0, 0.04)",
        "glass-btn": "0 4px 14px 0 rgba(79, 70, 229, 0.2)",
      },
      keyframes: {
        "blob-float": {
          "0%, 100%": { transform: "translate(0px, 0px) scale(1)" },
          "33%": { transform: "translate(30px, -50px) scale(1.1)" },
          "66%": { transform: "translate(-20px, 20px) scale(0.95)" },
        },
      },
      animation: {
        "blob-float": "blob-float 12s infinite ease-in-out",
      },
    },
  },
  plugins: [],
};

export default config;
