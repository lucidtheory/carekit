/** Jest configuration — the assignment's required test runner. */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "jsdom",
  roots: ["<rootDir>/src", "<rootDir>/sandbox"],
  moduleNameMapper: {
    "^@ds$": "<rootDir>/src/design-system/index.ts",
  },
  setupFilesAfterEnv: ["<rootDir>/src/test-setup.ts"],
  testMatch: ["**/*.test.ts", "**/*.test.tsx"],
  // sandbox holds per-run agent artefacts (including rejected runs); `npm test` and CI
  // exercise the merged tree only. The agent's verification loop passes its own
  // --testPathIgnorePatterns override when running sandbox suites.
  testPathIgnorePatterns: ["/node_modules/", "/sandbox/"],
};
