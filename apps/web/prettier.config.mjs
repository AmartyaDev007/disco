import * as tailwindcss from 'prettier-plugin-tailwindcss';

export default {
  semi: true,
  singleQuote: true,
  tabWidth: 2,
  plugins: [tailwindcss],
  tailwindStylesheet: './src/index.css',
};
