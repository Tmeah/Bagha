#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const APP_SLUG = 'bagha';
const OTA_HOST = 'https://ota.baseerah.ai';
const CF_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID || '85e916a9be743ba91c5de94abe9538cc';
const CF_KV_NAMESPACE_ID = process.env.CLOUDFLARE_OTA_KV_ID || 'e21b0e19b71a46e99e614a603935635e';

const args = process.argv.slice(2);
const skipBuild = args.includes('--skip-build');
const zipOnly = args.includes('--zip-only') || args.includes('--dry-run');
const versionIdx = args.indexOf('--version');
const explicitVersion = versionIdx >= 0 ? args[versionIdx + 1] : null;

const rootDir = resolve(process.cwd());
const pkg = JSON.parse(readFileSync(join(rootDir, 'package.json'), 'utf8'));

function defaultVersion() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = [
    now.getUTCFullYear(),
    pad(now.getUTCMonth() + 1),
    pad(now.getUTCDate()),
    pad(now.getUTCHours()),
    pad(now.getUTCMinutes()),
    pad(now.getUTCSeconds()),
  ].join('');
  return `${pkg.version}+${stamp}`;
}

const version = explicitVersion || defaultVersion();
if (!/^[A-Za-z0-9._+-]{1,80}$/.test(version)) {
  console.error(`Invalid version string: ${version}`);
  process.exit(1);
}

if (!skipBuild) {
  console.log('Building web bundle (App Store build, no Demo tools)...');
  // OTA bundles reach App Store users, so they must be the store build (guideline 2.3.1).
  execFileSync('npm', ['run', 'build:store'], { cwd: rootDir, stdio: 'inherit', shell: process.platform === 'win32' });
}

const distDir = join(rootDir, 'dist');
if (!existsSync(join(distDir, 'index.html'))) {
  console.error('dist/index.html not found. Run npm run build:store first.');
  process.exit(1);
}

// Refuse to ship a dev build (with --skip-build): only it contains the e2e test hook.
const assetsDir = join(distDir, 'assets');
const devBuild = existsSync(assetsDir) && readdirSync(assetsDir).some((f) => f.endsWith('.js') && readFileSync(join(assetsDir, f), 'utf8').includes('__bagha'));
if (devBuild) {
  console.error('dist/ is a dev build (has the test hook / Demo tools). Run npm run build:store first.');
  process.exit(1);
}

const outDir = join(rootDir, '.ota-bundles');
mkdirSync(outDir, { recursive: true });
const zipPath = join(outDir, `${APP_SLUG}-${version}.zip`);

// Create zip with index.html at archive root using python3 zipfile (works on Linux & macOS)
const pyScript = `
import os, sys, zipfile
dist_dir, out_zip = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for root, _, files in os.walk(dist_dir):
        for name in sorted(files):
            full = os.path.join(root, name)
            rel = os.path.relpath(full, dist_dir)
            zf.write(full, rel)
`;
execFileSync('python3', ['-c', pyScript, distDir, zipPath], { stdio: 'inherit' });

const zipBytes = readFileSync(zipPath);
const checksum = createHash('sha256').update(zipBytes).digest('hex');
const size = statSync(zipPath).size;

console.log(`Bundle ready: ${zipPath}`);
console.log(`  app:      ${APP_SLUG}`);
console.log(`  version:  ${version}`);
console.log(`  size:     ${size} bytes`);
console.log(`  sha256:   ${checksum}`);

if (zipOnly) {
  console.log('Dry run / --zip-only complete (not uploaded).');
  process.exit(0);
}

const token = process.env.CLOUDFLARE_OTA_TOKEN || process.env.CLOUDFLARE_API_TOKEN;
if (!token) {
  console.error('Set CLOUDFLARE_OTA_TOKEN (or CLOUDFLARE_API_TOKEN with KV Storage:Edit) to publish.');
  process.exit(1);
}

const kvBase = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/storage/kv/namespaces/${CF_KV_NAMESPACE_ID}/values`;

async function kvPut(key, body, contentType) {
  const res = await fetch(`${kvBase}/${encodeURIComponent(key)}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': contentType,
    },
    body,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`KV PUT ${key} failed (${res.status}): ${text}`);
  }
}

console.log(`Uploading bundle:${APP_SLUG}:${version} to Cloudflare KV...`);
await kvPut(`bundle:${APP_SLUG}:${version}`, zipBytes, 'application/octet-stream');

const manifest = {
  app: APP_SLUG,
  version,
  checksum,
  size,
  publishedAt: new Date().toISOString(),
};
console.log(`Updating manifest:${APP_SLUG}...`);
await kvPut(`manifest:${APP_SLUG}`, JSON.stringify(manifest), 'application/json');

const statusRes = await fetch(`${OTA_HOST}/status/${APP_SLUG}`);
console.log(`Published! Live status (${statusRes.status}): ${await statusRes.text()}`);
