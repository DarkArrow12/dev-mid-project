// Starts this computer's own Supabase in Docker and writes .env.local. Safe to run again.
// Run with: npm run setup
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

import { NETWORK, findOpenPorts, readAppSettings, run } from './local-supabase.mjs';

const ENV_FILE = '.env.local';

function succeeds(command, args) {
  try {
    run(command, args, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function stopWith(message) {
  console.error(message);
  process.exit(1);
}

if (!succeeds('docker', ['info'])) {
  stopWith('Docker is not running. Start Docker (or install it) and run this again.');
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

// Look at the real result instead of trusting the network's settings.
const openPorts = findOpenPorts(run('docker', ['ps', '--format', '{{.Names}} {{.Ports}}']));
if (openPorts.length > 0) {
  run('npx', ['supabase', 'stop'], { stdio: 'ignore' });
  stopWith(
    `Stopped: other computers could have reached your database (${openPorts.join(', ')}).\n` +
      `Run "docker network rm ${NETWORK}", then "npm run setup" again.`,
  );
}

// Replace only our own lines, so anything else in the file stays.
const settings = readAppSettings();
const existing = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8').split('\n') : [];
const others = existing.filter((line) => line.trim() && !(line.split('=')[0] in settings));
const ours = Object.entries(settings).map(([name, value]) => `${name}=${value}`);
writeFileSync(ENV_FILE, [...others, ...ours, ''].join('\n'));

console.log(`Ready. Settings are in ${ENV_FILE}.`);
console.log('Start the app:        npm start   (http://localhost:8081)');
console.log('Look at the database: http://127.0.0.1:54323');
