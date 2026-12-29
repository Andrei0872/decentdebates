import jest from "eslint-plugin-jest";
import playwright from "eslint-plugin-playwright";

export function unitTestRules(files, globalPackage = "@jest/globals") {
  return [
    {
      files,
      plugins: { jest },
      settings: { jest: { globalPackage, version: 29 } },
      rules: {
        "jest/no-focused-tests": "error",
        "jest/no-disabled-tests": "error",
      },
    },
  ];
}

export function playwrightRules(files) {
  return [
    {
      files,
      plugins: { playwright },
      rules: {
        "playwright/no-focused-test": "error",
        "playwright/no-skipped-test": "error",
      },
    },
  ];
}
