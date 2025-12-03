/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        poppins: ['Poppins', 'sans-serif'],
        goodtimes: ['Good Times', 'sans-serif'],
      },
      colors: {
        primary: '#338DFB',
        'primary-dark': '#2b75d9',
        'primary-light': '#5ba3fc',
      },
    },
  },
  plugins: [],
}
