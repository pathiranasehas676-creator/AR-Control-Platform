/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'accent-cyan': '#00faff',
        'accent-blue': '#0070ff',
        'accent-purple': '#9d00ff',
        'text-secondary': '#8e9aaf',
        'dim': '#4a5568',
      }
    },
  },
  plugins: [],
}
