import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import astro from 'eslint-plugin-astro';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    'dist/',
    '.astro/',
    '.wrangler/',
    'dist-preview/',
    'dist-stall/',
    'test-results/',
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  astro.configs.recommended,
  {
    files: ['src/**/*.{ts,astro}', 'tools/**/*.ts'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['*.{js,mjs}', 'tools/**/*.mjs', 'tests/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
  prettier,
);
