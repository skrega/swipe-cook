import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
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
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        panel: "hsl(var(--panel))",
        soft: "hsl(var(--soft))",
        chip: "hsl(var(--chip))",
        hero: {
          from: "hsl(var(--hero-from))",
          to: "hsl(var(--hero-to))",
          foreground: "hsl(var(--hero-fg))",
        },
        warn: {
          DEFAULT: "hsl(var(--warn-bg))",
          foreground: "hsl(var(--warn-fg))",
          border: "hsl(var(--warn-border))",
        },
      },
      backgroundImage: {
        "hero-card":
          "linear-gradient(to bottom right, hsl(var(--hero-from)), hsl(var(--hero-to)))",
        swipe:
          "linear-gradient(to bottom right, var(--swipe-from), var(--swipe-via), var(--swipe-to))",
      },
      boxShadow: {
        swipe: "0 16px 40px -14px var(--swipe-shadow)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        sans: ["DM Sans", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
