import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Warm near-black canvas; the board panel sits one step above it.
        ink: "#171511",
        panel: "#211E19",
        hole: "#100F0C",
        line: "#37332B",
        cream: "#E9E4D8",
        muted: "#8F897A",
        // Player colors: warm terracotta vs. cool sea green.
        clay: "#C2603F",
        sea: "#4E8A80",
      },
      fontFamily: {
        serif: ["var(--font-fraunces)", "Georgia", "serif"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
