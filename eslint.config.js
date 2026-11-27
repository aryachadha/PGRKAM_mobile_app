const { defineConfig } = require('eslint/config');
const coreConfig = require('eslint-config-expo/flat/utils/core.js');
const reactConfig = require('eslint-config-expo/flat/utils/react.js');
const expoConfig = require('eslint-config-expo/flat/utils/expo.js');
const { jsExtensions } = require('eslint-config-expo/flat/utils/extensions.js');
const globals = require('globals');

module.exports = defineConfig([
  ...coreConfig,
  ...reactConfig,
  ...expoConfig,
  {
    ignores: ['dist/*', 'node_modules/*', 'backend/*', 'ml-service/*', 'eslint.config.js', 'jest.config.js'],
  },
  {
    settings: {
      'import/extensions': jsExtensions,
      'import/resolver': {
        node: { extensions: jsExtensions },
      },
    },
    languageOptions: {
      globals: {
        ...globals.browser,
        __DEV__: 'readonly',
        process: 'readonly',
      },
    },
  },
  {
    files: ['__tests__/**/*.js', 'jest.setup.js'],
    languageOptions: {
      globals: {
        ...globals.node,
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        jest: 'readonly',
      },
    },
  },
]);
