import type { Config } from "tailwindcss";
const v = (n: string) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { bg: v("bg"), surface: v("surface"), ink: v("ink"), muted: v("muted"), line: v("line"),
      orchid: v("orchid"), magenta: v("magenta"), berry: v("berry"), jade: v("jade"),
      danger: v("danger"), warn: v("warn"), info: v("info") },
    fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] } } },
} satisfies Config;
