import tseslint from "typescript-eslint";

export function typedRules(files, untypedFiles = []) {
  return [
    {
      files,
      ignores: untypedFiles,
      plugins: { "@typescript-eslint": tseslint.plugin },
      languageOptions: {
        parser: tseslint.parser,
        parserOptions: { projectService: true },
      },
      rules: {
        "@typescript-eslint/no-floating-promises": "error",
        "@typescript-eslint/no-misused-promises": "error",
        "@typescript-eslint/switch-exhaustiveness-check": "error",
      },
    },
  ];
}
