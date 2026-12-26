import javascript from "@eslint/js";
import solid from "eslint-plugin-solid/configs/recommended";
import globals from "globals";

export default [
  { ignores: ["dist/", "dist-claude/", "dist-firebase/", "dist-prueba/", "data/", "**/node_modules/"] },
  javascript.configs.recommended,
  {
    rules: {
      // Nada de nombres de una sola letra: ni variables, ni parámetros, ni propiedades propias.
      "id-length": ["error", { min: 2, properties: "never", exceptions: ["X"] }],
      "no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "prefer-const": "error", eqeqeq: "error", "no-var": "error",
    },
  },
  { files: ["client/src/**/*.{js,jsx}"], ...solid, languageOptions: { ...solid.languageOptions, globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } } },
  { files: ["firebase/**/*.js", "server/**/*.js", "tests/**/*.js", "client/vite.config.js"], languageOptions: { globals: globals.nodeBuiltin } },
  { files: ["qa/**/*.js"], languageOptions: { globals: { ...globals.nodeBuiltin, ...globals.browser } } },
  { files: ["shared/**/*.js"], languageOptions: { globals: globals["shared-node-browser"] } },
];
