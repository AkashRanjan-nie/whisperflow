/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sara: {
          navy: {
            DEFAULT: "#0B192C",
            dark: "#060E18",
            light: "#1E3E62",
            surface: "#14253D",
          },
          warm: {
            DEFAULT: "#FAF9F6",
            surface: "#FFFFFF",
            subtle: "#F4F1EA",
            border: "#E7E2D8",
            text: "#1C1917",
            muted: "#57534E",
          },
          violet: {
            DEFAULT: "#6D28D9",
            light: "#8B5CF6",
            subtle: "#EDE9FE",
            surface: "#F5F3FF",
            border: "#DDD6FE",
          },
          status: {
            pending: "#64748B",
            running: "#2563EB",
            awaiting: "#D97706",
            completed: "#15803D",
            failed: "#B91C1C",
            cancelled: "#475569",
          },
        },
      },
      fontSize: {
        "senior-base": "var(--sara-base-font-size, 20px)",
        "senior-lg": "calc(var(--sara-base-font-size, 20px) * 1.2)",
        "senior-xl": "calc(var(--sara-base-font-size, 20px) * 1.4)",
        "senior-2xl": "calc(var(--sara-base-font-size, 20px) * 1.7)",
      },
      minHeight: {
        touch: "56px",
      },
      minWidth: {
        touch: "56px",
      },
    },
  },
  plugins: [],
};
