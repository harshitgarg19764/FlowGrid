import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  // Ignore backend (CommonJS), dist, and node_modules
  globalIgnores(['dist', 'frontend', 'backend/**', 'node_modules/**']),
  {
    // Only lint the React frontend source
    files: ['src/**/*.{js,jsx}', 'index.html', 'vite.config.js', 'eslint.config.js'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: { ...globals.browser, ...globals.es2022 },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'react-hooks/set-state-in-effect': 'off',
      // Allow ThemeContext and AuthContext to export both components and values
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true, allowExportNames: ['AuthContext', 'ThemeContext', 'useTheme', 'useAuth'] },
      ],
      // Date.now() inside a helper function (not called during render) is fine
      'react-hooks/purity': 'off',
    },
  },
]);
