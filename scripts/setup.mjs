// Starts this computer's own Supabase in Docker and writes .env.local. Safe to run again.
// Run with: npm run setup
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const NETWORK = 'ski-group-app-local';
const ENV_FILE = '.env.local';

function run(command, args, options = {}) {
  // npx is a .cmd file on Windows, which only starts through a shell. All arguments are fixed text.
  const shell = process.platform === 'win32' && command === 'npx';
  return execFileSync(command, args, { encoding: 'utf8', shell, ...options });
}

function succeeds(command, args) {
  try {
    run(command, args, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

if (!succeeds('docker', ['info'])) {
  console.error('Docker is not running. Start Docker (or install it) and run this again.');
  process.exit(1);
}

// Docker opens ports to the whole Wi-Fi by default, and the local database has a well-known
// password. This network makes every port reachable from this computer only.
if (!succeeds('docker', ['network', 'inspect', NETWORK])) {
  const localOnly = 'com.docker.network.bridge.host_binding_ipv4=127.0.0.1';
  run('docker', ['network', 'create', '--opt', localOnly, NETWORK]);
}

console.log('Starting Supabase. The first time downloads a few GB.');
run('npx', ['supabase', 'start', '--network-id', NETWORK], {
  stdio: ['ignore', 'ignore', 'inherit'],
});

const status = JSON.parse(
  run('npx', ['supabase', 'status', '-o', 'json'], { stdio: ['ignore', 'pipe', 'ignore'] }),
);
const values = {
  EXPO_PUBLIC_SUPABASE_URL: status.API_URL,
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
};

// Replace only our own two lines, so anything else in the file stays.
const existing = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8').split('\n') : [];
const others = existing.filter((line) => line.trim() && !(line.split('=')[0] in values));
const ours = Object.entries(values).map(([name, value]) => `${name}=${value}`);
writeFileSync(ENV_FILE, [...others, ...ours, ''].join('\n'));

console.log(`Ready. Settings are in ${ENV_FILE}.`);
console.log(`Start the app:        npm start   (http://localhost:8081)`);
console.log(`Look at the database: ${status.STUDIO_URL}`);
