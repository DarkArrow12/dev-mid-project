/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo/node',
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  testMatch: ['<rootDir>/src/**/*.integration.test.ts'],
};
