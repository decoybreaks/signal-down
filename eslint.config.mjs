import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // Turns off ESLint's formatting rules so they don't fight Prettier.
  // Quotes, brace style and blank-line limits are handled by Prettier
  // (see .prettierrc.json), which formats them the same way.
  prettier,
  // House rules, shared with frozenairmusic.github.io. They come after
  // `prettier` so it can't switch them off.
  {
    rules: {
      // Always use braces, even for one-line if/else/for bodies.
      curly: ['error', 'all'],
      // Blank line before every `return`.
      'padding-line-between-statements': ['error', { blankLine: 'always', prev: '*', next: 'return' }],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
]);
