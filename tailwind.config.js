import plugin from "tailwindcss/plugin";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        "switch-thumb": "hsl(var(--switch-thumb))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        // Bazar Frost grounds. Translucent tokens (well, frost, hairline, hover…) already carry
        // their alpha, so don't add an opacity modifier to them.
        surface: "hsl(var(--surface))",
        shelf: "hsl(var(--shelf))",
        bubble: "hsl(var(--bubble))",
        well: "hsl(var(--well))",
        frost: {
          DEFAULT: "hsl(var(--frost))",
          strong: "hsl(var(--frost-strong))",
          line: "hsl(var(--frost-line))",
        },
        hairline: "hsl(var(--hairline))",
        active: "hsl(var(--active))",
        hover: "hsl(var(--hover))",
        "faint-foreground": "hsl(var(--faint-foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          hover: "hsl(var(--primary-hover))",
          text: "hsl(var(--primary-text))",
          soft: "hsl(var(--primary-soft))",
        },
        "self-block": {
          DEFAULT: "hsl(var(--self-block))",
          foreground: "hsl(var(--self-block-foreground))",
          muted: "hsl(var(--self-block-muted))",
          quote: "hsl(var(--self-block-quote))",
        },
        signal: {
          DEFAULT: "hsl(var(--signal))",
          foreground: "hsl(var(--signal-foreground))",
          text: "hsl(var(--signal-text))",
          soft: "hsl(var(--signal-soft))",
        },
        spice: {
          indigo: "hsl(var(--spice-indigo))",
          saffron: "hsl(var(--spice-saffron))",
          "saffron-text": "hsl(var(--spice-saffron-text))",
          paprika: "hsl(var(--spice-paprika))",
          cardamom: "hsl(var(--spice-cardamom))",
          sumac: "hsl(var(--spice-sumac))",
          clay: "hsl(var(--spice-clay))",
          ink: "hsl(var(--spice-ink))",
        },
        overlay: "hsl(var(--overlay))",
        "scrim-media": "hsl(var(--scrim-media))",
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
          soft: "hsl(var(--destructive-soft))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },
        info: {
          DEFAULT: "hsl(var(--info))",
          foreground: "hsl(var(--info-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        sheet: "var(--radius-sheet)",
        float: "var(--radius-float)",
        tile: "var(--radius-tile)",
        row: "var(--radius-row)",
        bubble: "var(--radius-bubble)",
        tail: "var(--radius-tail)",
        capsule: "var(--radius-capsule)",
        space: "var(--radius-space)",
      },
      boxShadow: {
        sheet: "var(--shadow-sheet)",
        float: "var(--shadow-float)",
        overlay: "var(--shadow-overlay)",
        button: "var(--shadow-button)",
        tile: "var(--shadow-tile)",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      // Bazar Frost type scale: [size, { lineHeight, fontWeight, letterSpacing }]
      fontSize: {
        "large-title": ["30px", { lineHeight: "32px", fontWeight: "800", letterSpacing: "-0.035em" }],
        title: ["22px", { lineHeight: "26px", fontWeight: "800", letterSpacing: "-0.02em" }],
        heading: ["16px", { lineHeight: "22px", fontWeight: "750", letterSpacing: "-0.01em" }],
        "row-title": ["15px", { lineHeight: "20px", fontWeight: "650" }],
        body: ["14.5px", { lineHeight: "21px", fontWeight: "400" }],
        ui: ["13.5px", { lineHeight: "18px", fontWeight: "550" }],
        meta: ["12.5px", { lineHeight: "17px", fontWeight: "500" }],
        eyebrow: ["10.5px", { lineHeight: "14px", fontWeight: "650", letterSpacing: "0.08em" }],
        mono: ["11px", { lineHeight: "14px", fontWeight: "500" }],
        // Rail and tray labels
        label: ["10.5px", { lineHeight: "1.1", fontWeight: "600" }],
      },
      spacing: {
        "space-list": "var(--space-list)",
        "module-rail": "var(--module-rail)",
        "sheet-header": "var(--sheet-header)",
        control: "var(--control)",
        "control-touch": "var(--control-touch)",
      },
      transitionDuration: {
        fast: "var(--duration-fast)",
        base: "var(--duration-base)",
        slow: "var(--duration-slow)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: 0 },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: 0 },
        },
        "skeleton-shimmer": {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "skeleton-fade": {
          "0%, 100%": { opacity: "0.4" },
          "50%": { opacity: "1" },
        },
        "reaction-pop": {
          "0%": { transform: "scale(0)" },
          "60%": { transform: "scale(1.2)" },
          "100%": { transform: "scale(1)" },
        },
        "reaction-count-bump": {
          "0%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.4)" },
          "100%": { transform: "scale(1)" },
        },
        "reaction-exit": {
          "0%": { transform: "scale(1)", opacity: "1" },
          "100%": { transform: "scale(0)", opacity: "0" },
        },
        "reaction-blink": {
          "0%, 100%": { opacity: "0.5" },
          "50%": { opacity: "1" },
        },
        "gradient-pan": {
          to: { backgroundPosition: "200% center" },
        },
        marquee: {
          from: { transform: "translateX(0)" },
          to: { transform: "translateX(-50%)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "skeleton-shimmer": "skeleton-shimmer 2s ease-in-out infinite",
        "skeleton-fade": "skeleton-fade 1.5s ease-in-out infinite",
        "reaction-pop": "reaction-pop 0.2s ease-out",
        "reaction-count-bump": "reaction-count-bump 0.15s ease-out",
        "reaction-exit": "reaction-exit 0.15s ease-out forwards",
        "reaction-blink": "reaction-blink 0.4s ease-in-out 2",
        "gradient-pan": "gradient-pan 6s linear infinite",
        marquee: "marquee 60s linear infinite",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    // Touch devices: bigger controls (control-touch) and cheaper frost. A variant, not a `raw`
    // screen: any raw screen switches off Tailwind's `max-*` breakpoint variants (max-md:…)
    plugin(({ addVariant }) => addVariant("pointer-coarse", "@media (pointer: coarse)")),
  ],
}
