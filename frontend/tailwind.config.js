/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: Object.fromEntries([
        'page', 'surface', 'raised', 'inset', 'ink', 'secondary', 'muted',
        'line', 'tint', 'accent', 'accent-hover', 'on-accent',
        'success', 'danger', 'warning',
      ].map(name => [name, `rgb(var(--${name}) / <alpha-value>)`]).concat([
        ['whatsapp', '#25D366'],
      ])),
    },
  },
  plugins: [],
}