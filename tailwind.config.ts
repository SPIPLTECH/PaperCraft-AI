import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { navy: "#172B4D", slate2: "#526174", canvas: "#F6F8FA", accent: "#315E91", ok: "#27845B", warn: "#C58B36", line: "#E3E8EF", ink: "#17202C", muted: "#718096", danger: "#B4413A" },
    fontFamily: { sans: ["Inter", "Geist", "ui-sans-serif", "system-ui", "Segoe UI", "Nirmala UI", "sans-serif"] },
    boxShadow: { card: "0 1px 2px rgba(23,43,77,.06)" },
  } },
  plugins: [],
} satisfies Config;
