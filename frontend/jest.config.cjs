module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['@testing-library/jest-dom'],
  moduleNameMapper: {
    '\\.(css)$': '<rootDir>/test/styleMock.cjs',
    '\\.(jpg|jpeg|png|svg)$': '<rootDir>/test/fileMock.cjs',
  },
}
