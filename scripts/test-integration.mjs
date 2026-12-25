// Runs the app's own backend code against the Supabase on this computer.
import { spawnSync } from 'node:child_process';

import { readAppSettings } from './local-supabase.mjs';

const result = spawnSync(
  process.execPath,
  ['node_modules/jest/bin/jest.js', '--config', 'jest.integration.config.js'],
  { stdio: 'inherit', env: { ...process.env, ...readAppSettings() } },
);
process.exit(result.status ?? 1);
