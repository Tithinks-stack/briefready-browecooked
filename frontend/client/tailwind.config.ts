import type { Config } from "tailwindcss";
import path from "path";
import { fileURLToPath } from "url";
import tailwindcssAnimate from "tailwindcss-animate";

const currentDir =
  typeof __dirname !== "undefined"
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));
const clientSrc = path.join(currentDir, "src").replace(/\\/g, "/");

const config: Config = {
  darkMode: ["class"],
  content: [
    `${clientSrc}/pages/**/*.{js,ts,jsx,tsx,mdx}`,
    `${clientSrc}/components/**/*.{js,ts,jsx,tsx,mdx}`,
    `${clientSrc}/app/**/*.{js,ts,jsx,tsx,mdx}`,
  ],
  theme: {
    extend: {
      colors: {
        // Midnight Glass Core Palette
        midnight: {
          bg: "#080D1A",
          sidebar: "#0D1425",
          surface: "#111B30",
          elevated: "#16233D",
        },
        glass: {
          DEFAULT: "rgba(255, 255, 255, 0.06)",
          hover: "rgba(255, 255, 255, 0.09)",
          active: "rgba(255, 255, 255, 0.12)",
          border: "rgba(255, 255, 255, 0.10)",
          "border-strong": "rgba(255, 255, 255, 0.16)",
        },
        accent: {
          primary: "#8B9CFF",
          secondary: "#A78BFA",
          DEFAULT: "rgba(139, 156, 255, 0.14)",
          foreground: "#F4F6FC",
        },
        text: {
          primary: "#F4F6FC",
          secondary: "#929DB3",
          muted: "#64748B",
        },
        status: {
          success: "#34D399",
          warning: "#FBBF24",
          error: "#FB7185",
        },
        // shadcn semantic tokens mapped to Midnight Glass
        background: "#080D1A",
        foreground: "#F4F6FC",
        card: {
          DEFAULT: "rgba(255, 255, 255, 0.06)",
          foreground: "#F4F6FC",
        },
        popover: {
          DEFAULT: "#0F172A",
          foreground: "#F4F6FC",
        },
        primary: {
          DEFAULT: "#8B9CFF",
          foreground: "#080D1A",
        },
        secondary: {
          DEFAULT: "#111B30",
          foreground: "#F4F6FC",
        },
        muted: {
          DEFAULT: "rgba(255, 255, 255, 0.06)",
          foreground: "#929DB3",
        },
        destructive: {
          DEFAULT: "#FB7185",
          foreground: "#080D1A",
        },
        border: "rgba(255, 255, 255, 0.10)",
        input: "rgba(255, 255, 255, 0.12)",
        ring: "#8B9CFF",
      },
      borderRadius: {
        lg: "1rem",
        md: "0.75rem",
        sm: "0.5rem",
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        glass: "0 8px 32px rgba(2, 6, 23, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
        "glass-sm": "0 4px 16px rgba(2, 6, 23, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.06)",
        "glass-lg": "0 20px 50px rgba(2, 6, 23, 0.60), inset 0 1px 0 rgba(255, 255, 255, 0.10)",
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
  plugins: [tailwindcssAnimate],
};

export default config;
