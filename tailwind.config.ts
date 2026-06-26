import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef8f4",
          100: "#d8efe6",
          500: "#23866f",
          600: "#1d6f5d",
          700: "#185a4d",
          900: "#123b34"
        },
        ink: {
          50: "#f8fafc",
          100: "#eef2f7",
          300: "#c9d3df",
          500: "#65758b",
          700: "#314056",
          900: "#162033"
        }
      },
      boxShadow: {
        soft: "0 18px 45px rgba(22, 32, 51, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
