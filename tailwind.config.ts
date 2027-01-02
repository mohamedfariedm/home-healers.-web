import type { Config } from "tailwindcss";

const channel = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const scale = (prefix: string, steps: (string | number)[]) =>
  Object.fromEntries(steps.map((step) => [step, channel(`${prefix}-${step}`)]));

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-alexandria)", "system-ui", "sans-serif"],
      },
      width: {
        sidebar: "310px",
      },
      gridTemplateColumns: {
        repeat_250: "repeat(auto-fit, minmax(250px, 1fr))",
        repeat_300: "repeat(auto-fit, minmax(300px, 1fr))",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
        "brand-gradient":
          "linear-gradient(135deg, rgb(var(--brand-900)) 0%, rgb(var(--brand-700)) 55%, rgb(var(--sky-600)) 100%)",
        "ice-gradient":
          "linear-gradient(180deg, rgb(var(--surface-ice)) 0%, rgb(var(--surface)) 100%)",
      },
      fontSize: {
        caption: ["0.75rem", { lineHeight: "1.125rem" }],
        "body-sm": ["0.875rem", { lineHeight: "1.375rem" }],
        body: ["1rem", { lineHeight: "1.75rem" }],
        "body-lg": ["1.125rem", { lineHeight: "1.875rem" }],
        "heading-sm": ["1.25rem", { lineHeight: "1.75rem", fontWeight: "600" }],
        heading: ["clamp(1.5rem, 1.2rem + 1.2vw, 2rem)", { lineHeight: "1.3", fontWeight: "700" }],
        "heading-lg": ["clamp(1.75rem, 1.3rem + 1.8vw, 2.5rem)", { lineHeight: "1.25", fontWeight: "700" }],
        display: ["clamp(2rem, 1.4rem + 2.6vw, 3.5rem)", { lineHeight: "1.15", fontWeight: "800" }],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "4xl": "2rem",
      },
      boxShadow: {
        xs: "0 1px 2px rgb(16 24 40 / 0.05)",
        soft: "var(--shadow-soft)",
        card: "var(--shadow-card)",
        "card-hover": "var(--shadow-card-hover)",
        lift: "var(--shadow-lift)",
        cta: "var(--shadow-cta)",
        glass: "var(--shadow-glass)",
      },
      colors: {
        brand: { DEFAULT: channel("brand-900"), ...scale("brand", STEPS) },
        sky: { DEFAULT: channel("sky-500"), ...scale("sky", STEPS) },
        ink: {
          DEFAULT: channel("ink"),
          soft: channel("ink-soft"),
          muted: channel("ink-muted"),
          subtle: channel("ink-subtle"),
        },
        surface: {
          DEFAULT: channel("surface"),
          subtle: channel("surface-subtle"),
          ice: channel("surface-ice"),
          mint: channel("surface-mint"),
        },
        line: {
          DEFAULT: channel("line"),
          soft: channel("line-soft"),
          strong: channel("line-strong"),
        },
        success: {
          DEFAULT: channel("success"),
          soft: channel("success-soft"),
          strong: channel("success-strong"),
        },
        warning: {
          DEFAULT: channel("warning"),
          soft: channel("warning-soft"),
          strong: channel("warning-strong"),
        },
        danger: {
          DEFAULT: channel("danger"),
          soft: channel("danger-soft"),
          strong: channel("danger-strong"),
        },
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        primary: { DEFAULT: channel("sky-500"), foreground: "#ffffff" },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        error: channel("danger"),
      },
      keyframes: {
        "caret-blink": {
          "0%,70%,100%": { opacity: "1" },
          "20%,50%": { opacity: "0" },
        },
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(calc(-100% - var(--gap)))" },
        },
        "marquee-rtl": {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(calc(100% - var(--gap)))" },
        },
        "marquee-vertical": {
          from: { transform: "translateY(0)" },
          to: { transform: "translateY(calc(-100% - var(--gap)))" },
        },
        sparkle: {
          "0%, 100%": { opacity: "0.75", scale: "0.9" },
          "50%": { opacity: "1", scale: "1" },
        },
        meteor: {
          "0%": { transform: "translateY(-20%) translateX(-50%)" },
          "100%": { transform: "translateY(300%) translateX(-50%)" },
        },
        trail: {
          "0%": { "--angle": "0deg" },
          "100%": { "--angle": "360deg" },
        },
        appear: {
          from: { opacity: "0", transform: "scale(0.8)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "none" },
        },
        "sheet-up": {
          from: { transform: "translateY(100%)" },
          to: { transform: "none" },
        },
        shimmer: {
          from: { backgroundPosition: "200% 0" },
          to: { backgroundPosition: "-200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
      animation: {
        "caret-blink": "caret-blink 1.25s ease-out infinite",
        marquee: "marquee var(--duration) linear infinite",
        "marquee-rtl": "marquee-rtl var(--duration) linear infinite",
        "marquee-vertical": "marquee-vertical var(--duration) linear infinite",
        sparkle: "sparkle 2s ease-in-out infinite",
        meteor: "meteor var(--duration) var(--delay) ease-in-out infinite",
        trail: "trail var(--duration) linear infinite",
        appear: "appear 0.3s ease-out",
        "fade-up": "fade-up 0.5s cubic-bezier(0.22, 1, 0.36, 1) both",
        "sheet-up": "sheet-up 0.35s cubic-bezier(0.22, 1, 0.36, 1) both",
        shimmer: "shimmer 1.6s linear infinite",
        float: "float 6s ease-in-out infinite",
      },
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      screens: {
        xs: "475px",
        sm: "640px",
        md: "768px",
        lg: "1024px",
        xl: "1280px",
        "2xl": "1400px",
        "3xl": "1536px",
      },
    },
  },
  plugins: [
    require("tailwindcss-animated"),
    require("tailwindcss-animate"),
    function ({ addUtilities }: { addUtilities: any }) {
      addUtilities({
        ".rotate-y-180": { transform: "rotateY(180deg)" },
        ".rotate-y-0": { transform: "rotateY(0deg)" },
        ".perspective": { perspective: "1000px" },
      });
    },
  ],
};
export default config;
