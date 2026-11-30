// ESLint: checks the code for mistakes and risky patterns (NFR-11).
// Run it with:  npm run lint
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  { ignores: ['node_modules/**', 'uploads/**'] },

  // ESLint's recommended rules (unused variables, typos in names, unreachable code, ...)
  js.configs.recommended,

  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'commonjs', // the backend uses require / module.exports
      globals: globals.node, // knows about process, __dirname, console, ...
    },
    rules: {
      // Express needs (err, req, res, next) even when some are unused.
      'no-unused-vars': ['warn', { args: 'after-used', argsIgnorePattern: '^(next|req|res|_)' }],
    },
  },
];
