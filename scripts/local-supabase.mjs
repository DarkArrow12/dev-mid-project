// What the other scripts need to know about this computer's Supabase.
import { execFileSync } from 'node:child_process';

export const NETWORK = 'ski-group-app-local';
const PORTS_OWNER = 'ski-group-app'; // "project_id" in supabase/config.jsonc

export function run(command, args, options = {}) {
  // npx is a .cmd file on Windows, which only starts through a shell. All arguments are fixed text.
  const shell = process.platform === 'win32' && command === 'npx';
  return execFileSync(command, args, { encoding: 'utf8', shell, ...options });
}

/** The settings the app reads, taken from the running Supabase. Throws if one is missing. */
export function readAppSettings() {
  const output = run('npx', ['supabase', 'status', '-o', 'json'], {
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const { API_URL: url, PUBLISHABLE_KEY: publishableKey } = JSON.parse(output);
  if (!url || !['127.0.0.1', 'localhost'].includes(new URL(url).hostname) || !publishableKey) {
    throw new Error('Supabase is running, but did not report a local address and a key.');
  }
  return {
    EXPO_PUBLIC_SUPABASE_URL: url,
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
  };
}

/** From the output of "docker ps", the ports other computers could reach. Should be empty. */
export function findOpenPorts(dockerPs) {
  return dockerPs
    .split('\n')
    .filter((line) => line.split(' ')[0].endsWith(`_${PORTS_OWNER}`))
    .flatMap((line) => line.split(/[ ,]+/).filter((part) => part.includes('->')))
    .filter((port) => !port.startsWith('127.0.0.1:') && !port.startsWith('[::1]:'));
}
