/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./public/index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        forest: "#10261c",
        leaf: "#b9e6a3",
        cream: "#f6f7f2",
      },
    },
  },
  plugins: [],
};
