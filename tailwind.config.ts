import type { Config } from "tailwindcss";
// Fluent 2 (Microsoft 365) design tokens. Legacy token names are kept so every page re-themes without edits.
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: {
      brand: { DEFAULT: "#0F6CBD", hover: "#115EA3", pressed: "#0C3B5E", dark: "#0F548C", tint: "#EBF3FC", tint2: "#CFE4FA", bar: "#0F6CBD" },
      navy: "#242424", ink: "#242424", slate2: "#424242", muted: "#616161", canvas: "#F5F5F5", surface: "#FAFAFA", line: "#E0E0E0", stroke: "#D1D1D1",
      accent: "#0F6CBD", ok: "#107C10", warn: "#BC4B09", danger: "#C50F1F",
    },
    fontFamily: { sans: ["Segoe UI Variable Text", "Segoe UI", "-apple-system", "BlinkMacSystemFont", "Roboto", "Helvetica Neue", "Nirmala UI", "sans-serif"] },
    borderRadius: { sm: "2px", DEFAULT: "4px", md: "4px", lg: "8px", xl: "12px" },
    boxShadow: {
      card: "0 0 2px rgba(0,0,0,.12), 0 1px 2px rgba(0,0,0,.14)",
      hover: "0 0 2px rgba(0,0,0,.12), 0 4px 8px rgba(0,0,0,.14)",
      lg: "0 0 2px rgba(0,0,0,.12), 0 8px 16px rgba(0,0,0,.14)",
      xl: "0 0 8px rgba(0,0,0,.12), 0 32px 64px rgba(0,0,0,.14)",
      bar: "0 1px 0 rgba(0,0,0,.06)",
    },
    keyframes: {
      "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
      "pop-in": { from: { opacity: "0", transform: "translateY(8px) scale(.98)" }, to: { opacity: "1", transform: "none" } },
      "slide-in": { from: { opacity: "0", transform: "translateX(16px)" }, to: { opacity: "1", transform: "none" } },
      "slide-right": { from: { transform: "translateX(-100%)" }, to: { transform: "none" } },
    },
    animation: { "fade-in": "fade-in .15s ease-out", "pop-in": "pop-in .2s cubic-bezier(.1,.9,.2,1)", "slide-in": "slide-in .25s cubic-bezier(.1,.9,.2,1)", "slide-right": "slide-right .2s cubic-bezier(.1,.9,.2,1)" },
  } },
  plugins: [],
} satisfies Config;
