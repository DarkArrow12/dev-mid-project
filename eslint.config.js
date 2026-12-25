const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

// These two rules keep the folder structure honest (docs/architecture.md, "Folder structure").
const supabaseOnlyInAdapter = {
  group: ['@supabase/*', '@/api/supabase', '@/api/supabase/*', '**/api/supabase/*'],
  message: 'Only src/api may touch Supabase. Import from "@/api" instead.',
};
const coreStaysPure = {
  group: [
    'react',
    'react-*',
    'react/*',
    'react-native/*',
    'expo',
    'expo-*',
    '@expo/*',
    '@/api',
    '@/api/*',
    '@/app/*',
    '@/features/*',
    '@/components/*',
  ],
  message: 'src/core is plain TypeScript: no React, Expo or backend code.',
};

module.exports = defineConfig([
  {
    ignores: [
      'dist/**',
      '.expo/**',
      'node_modules/**',
      'supabase/.temp/**',
      'src/api/supabase/database.types.ts',
    ],
  },
  expoConfig,
  prettierConfig,
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/api/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [supabaseOnlyInAdapter] }] },
  },
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [supabaseOnlyInAdapter, coreStaysPure] }],
    },
  },
]);
