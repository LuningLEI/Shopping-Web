/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ac: {
          background: "FFFFFF",
          light_blue: "#17253A",
          yellow: "#E9993E",
          blue:"#1D2D47",
          DEFAULT: "#131921",
        },
      },
    },
  },
  plugins: [],
};