import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-cairo)", "system-ui", "sans-serif"],
      },
      colors: {
        lab: {
          50: "#f4f8fb",
          100: "#e8f0f6",
          200: "#c9dce8",
          300: "#9bbfd4",
          400: "#5e96b5",
          500: "#3d7a9e",
          600: "#2f6284",
          700: "#2a506c",
          800: "#27445a",
          900: "#243a4c",
        },
        chem: {
          accent: "#0d9488",
          deep: "#0f766e",
          warn: "#c2410c",
        },
      },
      boxShadow: {
        panel: "0 4px 24px -4px rgba(15, 76, 92, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
