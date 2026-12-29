import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        serif: ["var(--font-playfair)", "Georgia", "serif"],
      },
      colors: {
        brand: {
          gold: "#F59E0B",
          amber: "#D97706",
          copper: "#EA580C",
          navy: "#020617",
          surface: "#0B1224",
        },
      },
      boxShadow: {
        glow: "0 0 40px -10px rgba(245, 158, 11, 0.35)",
        card: "0 20px 50px -20px rgba(0, 0, 0, 0.75)",
      },
    },
  },
  plugins: [],
};

export default config;
