// Writes TypeScript types that match the local database. Run after every migration.
// With --check it changes nothing and fails if the committed file is out of date.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'src/api/supabase/database.types.ts';
const types = execFileSync(
  'npx',
  ['supabase', 'gen', 'types', 'typescript', '--schema', 'public'],
  {
    encoding: 'utf8',
    shell: process.platform === 'win32',
    stdio: ['ignore', 'pipe', 'inherit'],
  },
);

if (!process.argv.includes('--check')) {
  writeFileSync(FILE, types);
} else if (readFileSync(FILE, 'utf8') !== types) {
  console.error(`${FILE} does not match the migrations. Run "npm run db:types" and commit it.`);
  process.exit(1);
}
