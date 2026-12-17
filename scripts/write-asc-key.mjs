import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Writes the App Store Connect API key to disk. Never prints the key.
const raw = process.env.ASC_KEY_P8 || '';
if (!raw) {
  console.error('ASC_KEY_P8 is not set');
  process.exit(1);
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.env.ASC_KEY_PATH || join(root, 'ios/App/AuthKey.p8');
mkdirSync(dirname(out), { recursive: true });

let body;
if (raw.includes('BEGIN PRIVATE KEY')) {
  body = raw.replace(/\\n/g, '\n');
} else {
  body = Buffer.from(raw.replace(/\s+/g, ''), 'base64').toString('utf8');
}
if (!body.includes('BEGIN PRIVATE KEY')) {
  console.error('ASC_KEY_P8 did not look like a PEM key after decode');
  process.exit(1);
}
if (!body.endsWith('\n')) body += '\n';
writeFileSync(out, body, { mode: 0o600 });
console.log('Wrote API key file');
