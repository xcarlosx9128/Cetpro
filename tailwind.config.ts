import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#effaf7",
          100: "#d7f2e9",
          200: "#b2e5d6",
          300: "#7ed1bc",
          400: "#49b69e",
          500: "#279984",
          600: "#197b6b",
          700: "#176357",
          800: "#164f47",
          900: "#143f3a",
          950: "#092521"
        },
        ink: {
          50: "#f7f9fc",
          100: "#edf1f6",
          200: "#dde4ec",
          300: "#c5d0dd",
          400: "#94a3b8",
          500: "#64748b",
          600: "#475569",
          700: "#334155",
          800: "#1e293b",
          900: "#0f172a",
          950: "#080f1d"
        }
      },
      borderRadius: {
        md: "0.625rem",
        lg: "0.875rem",
        xl: "1.125rem",
        "2xl": "1.5rem"
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15, 23, 42, 0.04), 0 12px 32px rgba(15, 23, 42, 0.08)",
        card: "0 1px 2px rgba(15, 23, 42, 0.035), 0 5px 18px rgba(15, 23, 42, 0.055)",
        lift: "0 16px 45px rgba(15, 23, 42, 0.12)"
      }
    }
  },
  plugins: []
};

export default config;
