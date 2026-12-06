import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Heebo", "Assistant", "system-ui", "sans-serif"] },
      colors: {
        brand: {
          50: "#f5f3ff", 100: "#ede9fe", 200: "#ddd6fe", 300: "#c4b5fd",
          400: "#a78bfa", 500: "#8b5cf6", 600: "#7c3aed", 700: "#6d28d9", 800: "#5b21b6",
        },
      },
      boxShadow: { card: "0 1px 2px rgba(16,24,40,.05), 0 8px 24px rgba(16,24,40,.06)" },
    },
  },
  plugins: [],
};
export default config;
