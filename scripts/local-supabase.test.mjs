import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findOpenPorts } from './local-supabase.mjs';

test('reports a database that other computers can reach', () => {
  const output =
    'supabase_db_ski-group-app 0.0.0.0:54322->5432/tcp, [::]:54322->5432/tcp\n' +
    'supabase_auth_ski-group-app 9999/tcp\n';
  assert.deepEqual(findOpenPorts(output), ['0.0.0.0:54322->5432/tcp', '[::]:54322->5432/tcp']);
});

test('accepts ports that only this computer can reach', () => {
  const output =
    'supabase_db_ski-group-app 127.0.0.1:54322->5432/tcp\n' +
    'supabase_kong_ski-group-app 8001/tcp, 8443-8444/tcp, 127.0.0.1:54321->8000/tcp\n';
  assert.deepEqual(findOpenPorts(output), []);
});

test("ignores other projects' containers", () => {
  assert.deepEqual(findOpenPorts('another-project 0.0.0.0:3000->3000/tcp\n'), []);
});
