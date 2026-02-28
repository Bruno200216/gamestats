/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
    "./pages/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: { 
          base: "var(--bg-base)", 
          muted: "var(--bg-muted)" 
        },
        surface: { 
          DEFAULT: "var(--surface)", 
          elevated: "var(--surface-elevated)" 
        },
        text: { 
          primary: "var(--text-primary)", 
          secondary: "var(--text-secondary)", 
          muted: "var(--text-muted)",
          inverse: "var(--text-inverse)"
        },
        border: { 
          subtle: "var(--border-subtle)", 
          strong: "var(--border-strong)",
          focus: "var(--border-focus)"
        },
        brand: { 
          DEFAULT: "var(--brand)", 
          600: "var(--brand-600)" 
        },
        positive: "var(--positive)",
        negative: "var(--negative)",
        info: "var(--info)",
      },
      borderRadius: { 
        sm: "8px",
        md: "12px",
        lg: "16px",
        xl: "20px",
        pill: "9999px"
      },
      boxShadow: { 
        sm: "0 1px 2px rgba(0,0,0,0.5)",
        md: "0 6px 16px rgba(0,0,0,0.45)",
        lg: "0 10px 24px rgba(0,0,0,0.5)"
      },
      spacing: {
        0: "0px",
        1: "4px",
        2: "8px",
        3: "12px",
        4: "16px",
        5: "20px",
        6: "24px",
        8: "32px",
        10: "40px",
        12: "48px"
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "Noto Sans"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "Liberation Mono", "Courier New", "monospace"]
      }
    },
  },
  plugins: [],
}