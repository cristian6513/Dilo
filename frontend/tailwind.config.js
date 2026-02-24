/** @type {import('tailwindcss').Config} */
export default {
    darkMode: ["class"],
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                border: "hsl(var(--border))",
                input: "hsl(var(--input))",
                ring: "hsl(var(--ring))",
                background: "hsl(var(--background))",
                foreground: "hsl(var(--foreground))",
                primary: {
                    DEFAULT: '#ff5024', // Dilo Primary
                    dark: '#cc320b',
                    foreground: '#FFFFFF'
                },
                "background-light": "#f8f6f5",
                "background-dark": "#1a100e",
                "glass-light": "rgba(255, 255, 255, 0.7)",
                "glass-dark": "rgba(30, 20, 18, 0.6)",
                // Admin Theme (Blue)
                "admin-primary": "#2b8cee",
                "admin-bg-light": "#e0f2fe", // Light Blue 50-100ish
                "admin-bg-dark": "#0B1116", // Deepest Navy/Black
                "admin-surface": "#151F2B", // Card Navy
                "admin-surface": "#151F2B", // Card Navy
                "admin-surface-highlight": "#1E293B",
                // Kanban / Neon Theme
                "surface-dark": "#161b2c",
                "neon-coral": "#ff6b6b",
                "neon-cyan": "#00f0ff",
                "neon-green": "#0bda65",
                secondary: {
                    DEFAULT: '#1A237E', // Deep Navy
                    foreground: '#FFFFFF'
                },
                destructive: {
                    DEFAULT: "hsl(var(--destructive))",
                    foreground: "hsl(var(--destructive-foreground))",
                },
                muted: {
                    DEFAULT: "hsl(var(--muted))",
                    foreground: "hsl(var(--muted-foreground))",
                },
                accent: {
                    DEFAULT: "hsl(var(--accent))",
                    foreground: "hsl(var(--accent-foreground))",
                },
                // Light Mode Magic Setup Colors
                "dilo-coral": "#FF5722",
                "soft-gray": "#F5F7FA",
                "text-main": "#1A202C",
                "text-muted": "#718096",
                "surface-white": "#FFFFFF",
                popover: {
                    DEFAULT: "hsl(var(--popover))",
                    foreground: "hsl(var(--popover-foreground))",
                },
                card: {
                    DEFAULT: "hsl(var(--card))",
                    foreground: "hsl(var(--card-foreground))",
                },
            },
            fontFamily: {
                "display": ["Space Grotesk", "sans-serif"],
                "body": ["Noto Sans", "sans-serif"],
            },
            borderRadius: {
                lg: "1.5rem",
                xl: "2rem",
                "2xl": "3rem",
                md: "calc(var(--radius) - 2px)",
                sm: "calc(var(--radius) - 4px)",
            },
            boxShadow: {
                'glow': '0 0 20px -5px rgba(255, 80, 36, 0.5)',
                'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
                'glass-inset': 'inset 0 0 0 1px rgba(255, 255, 255, 0.1)',
                '3d': '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05), inset 0 -4px 0 0 rgba(0,0,0,0.1)',
                '3d-primary': '0 4px 0 0 #cc320b',
                // New Magic Setup Shadows
                'glow-coral': '0 0 15px -3px rgba(255, 107, 107, 0.4)',
                'glow-intense': '0 0 30px -5px rgba(244, 92, 37, 0.7)',
                '3d-float': '0 10px 20px -5px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05)',
                // Light Mode Shadows
                'soft-lift': '0 10px 40px -10px rgba(0,0,0,0.08)',
                'crisp': '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
                'glass-light': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
                '3d-pronounced': '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                'inner-depth': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
            },
            backgroundImage: {
                'grid-pattern': "linear-gradient(to right, #1e2330 1px, transparent 1px), linear-gradient(to bottom, #1e2330 1px, transparent 1px)",
                'grid-pattern-light': "linear-gradient(to right, #E2E8F0 1px, transparent 1px), linear-gradient(to bottom, #E2E8F0 1px, transparent 1px)",
            },
            backdropBlur: {
                'xs': '2px',
            },
            keyframes: {
                'pulse-liquid': {
                    '0%': { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(255, 80, 36, 0.7)' },
                    '70%': { transform: 'scale(1.05)', boxShadow: '0 0 0 20px rgba(255, 80, 36, 0)' },
                    '100%': { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(255, 80, 36, 0)' },
                },
                'fade-in-up': {
                    '0%': { opacity: '0', transform: 'translateY(20px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                'shimmer': {
                    '0%': { backgroundPosition: '-200% 0' },
                    '100%': { backgroundPosition: '200% 0' },
                },
                'float': {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-20px)' },
                },
                'aurora': {
                    '0%': { backgroundPosition: '50% 50%, 50% 50%' },
                    '100%': { backgroundPosition: '350% 50%, 350% 50%' },
                },
                'glimmer': {
                    '0%, 100%': { opacity: '1' },
                    '50%': { opacity: '0.5' },
                }
            },
            animation: {
                'pulse-liquid': 'pulse-liquid 2s infinite',
                'fade-in-up': 'fade-in-up 0.5s ease-out forwards',
                'shimmer': 'shimmer 2.5s linear infinite',
                'float': 'float 6s ease-in-out infinite',
                'aurora': 'aurora 60s linear infinite',
                'glimmer': 'glimmer 2s linear infinite',
            }
        }
    },
    plugins: [],
}
