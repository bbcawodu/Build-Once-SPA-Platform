/**
 * RFC-001 Architectural & Strict TypeScript ESLint Flat Config (§14).
 * Enforces zero escape hatches, platform isolation, and selector boundaries.
 */
export default [
  {
    ignores: ['**/dist/**', '**/dist-lib/**', '**/dist-legacy/**', '**/dist-packages/**', '**/node_modules/**', '**/cdk.out/**'],
  },
  {
    files: ['packages/*/src/**/*.ts', 'tools/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'TSAnyKeyword',
          message: 'RFC-001: Explicit `any` is forbidden. Use `unknown` with type guards or generics.',
        },
        {
          selector: 'MemberExpression[object.name="navigator"][property.name="userAgent"]',
          message: 'RFC-001 §4.1: Keep navigator.userAgent isolated inside platform/device modules.',
        },
      ],
    },
  },
];
