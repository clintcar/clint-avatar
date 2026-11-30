/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}", "./app/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        chwe: {
          blue: "#806520",
          "blue-dark": "#49380d",
          "blue-deep": "#171717",
          green: "#cfb87c",
          "green-dark": "#9b7d39",
          ink: "#232323",
          muted: "#5f666b",
          line: "#e4e0d6",
          soft: "#f8f6f0",
          mist: "#f8f6f0",
        },
      },
      fontFamily: {
        sans: ["Arial", "Helvetica", "sans-serif"],
      },
      boxShadow: {
        chwe: "0 12px 30px rgba(20,20,20,.1)",
      },
    },
  },
};
