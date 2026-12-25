/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  testMatch: ['<rootDir>/src/**/*.test.{ts,tsx}'],
  // These need the local database. Run them with "npm run test:integration".
  testPathIgnorePatterns: ['/node_modules/', '\\.integration\\.test\\.'],
};
