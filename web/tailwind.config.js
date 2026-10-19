/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Brand design tokens (UI Pro Max approach: name by role, not hue).
        brand: {
          DEFAULT: '#4f46e5', // indigo-600
          fg: '#ffffff',
          soft: '#eef2ff',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
