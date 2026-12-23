/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EEF4FF',
          100: '#DCE8FF',
          200: '#B8D2FF',
          300: '#99BBFF',
          400: '#4D88FF',
          500: '#0156FF', // Official Electric Cobalt
          600: '#0038B8', // Official Royal Indigo
          700: '#002D96',
          800: '#002273',
          900: '#071430', // Official Deep Midnight
          950: '#0A0F1C', // Official Obsidian Ink
        },
        slate: {
          850: '#0E1935',
          950: '#0A0F1C',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Capriola', 'sans-serif'],
        heading: ['Capriola', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace'],
      }
    },
  },
  plugins: [],
};
