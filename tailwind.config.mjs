/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        paper: '#FCFBF7',
        sheet: '#FFFFFF',
        ink: '#151515',
        muted: '#525252',
        rule: '#D6D1C7',
        slatebrand: '#2E5378',
        crimson: '#B8292F',
        crimsonhover: '#961F24',
        tintwarn: '#FDF2F2',
        tintslate: '#F1F5F9',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        arch: '3px 3px 0 #151515',
        'arch-sm': '2px 2px 0 #151515',
        'arch-crimson': '3px 3px 0 #B8292F',
      },
    },
  },
  plugins: [],
};
