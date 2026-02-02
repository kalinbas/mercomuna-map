/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'cdmx-pink': '#E91E8C',
        'cdmx-dark': '#1a1a2e',
      }
    },
  },
  plugins: [],
}
