import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0a1a33",
          2: "#0f1f42",
          3: "#12224a",
          deep: "#060e1e",
        },
        cream: {
          DEFAULT: "#F4EDE0",
          2: "#EBE1CF",
          3: "#FBF7EE",
        },
        amber: {
          DEFAULT: "#f59a0b",
          2: "#dc8700",
          ink: "#8a4f00",
        },
        gold: "#ffc766",
        mut: "#a9b8d0",
        "ink-2": "#4a5675",
        "paper-line": "rgba(10,26,51,0.12)",
        line: "rgba(160,185,230,0.2)",
      },
      fontFamily: {
        serif: ["Fraunces", "Georgia", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        paper: "0 1px 0 rgba(251,247,238,.9) inset, 0 2px 4px rgba(3,10,24,.12), 0 18px 34px -18px rgba(3,10,24,.55)",
        lift: "0 2px 4px rgba(3,10,24,.14), 0 28px 44px -20px rgba(3,10,24,.7)",
      },
    },
  },
  plugins: [],
};
export default config;
