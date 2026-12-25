// Proves that ESLint really stops imports across the folder walls (AGENTS.md, "Where code goes").
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ESLint } from 'eslint';

const eslint = new ESLint();

async function isBlocked(filePath, imported) {
  const code = `import * as thing from '${imported}';\nexport const used = thing;\n`;
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.some((message) => message.ruleId === 'no-restricted-imports');
}

const forbidden = [
  ['src/core/x.ts', 'react'],
  ['src/core/x.ts', 'expo-location'],
  ['src/core/x.ts', '@/api'],
  ['src/core/x.ts', '../api'],
  ['src/core/x.ts', '../features/trips/trips'],
  ['src/core/x.tsx', 'react-native'],
  ['src/core/x.ts', '@supabase/supabase-js'],
  ['src/features/trips/x.ts', '@supabase/supabase-js'],
  ['src/features/trips/x.tsx', '@/api/supabase/client'],
  ['src/features/trips/x.ts', '../../api/supabase'],
  ['src/app/x.tsx', '../api/supabase/client'],
];
const allowed = [
  ['src/core/x.ts', './server-clock'],
  ['src/features/trips/x.ts', '@/api'],
  ['src/features/trips/x.ts', '@/core/server-clock'],
  ['src/api/supabase/x.ts', '@supabase/supabase-js'],
];

for (const [file, imported] of forbidden) {
  test(`${file} may not import ${imported}`, async () => {
    assert.equal(await isBlocked(file, imported), true);
  });
}
for (const [file, imported] of allowed) {
  test(`${file} may import ${imported}`, async () => {
    assert.equal(await isBlocked(file, imported), false);
  });
}
