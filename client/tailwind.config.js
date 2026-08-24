/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f7ff',
          100: '#dceeff',
          200: '#b6dcff',
          300: '#7cc0ff',
          400: '#3d9fff',
          500: '#0f7fff',
          600: '#0061e6',
          700: '#004cb8',
          800: '#003a8c',
          900: '#062c63',
        },
        accent: {
          400: '#ff9c4a',
          500: '#ff8114',
          600: '#e6660a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
