import { spawnSync } from 'node:child_process';
import { mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const face = join(root, 'public/img/face.webp');
const cute = join(root, 'public/img/cute.webp');
const resources = join(root, 'resources');
mkdirSync(resources, { recursive: true });
mkdirSync(join(root, 'public'), { recursive: true });

function run(args) {
  const r = spawnSync('ffmpeg', args, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg failed: ' + args.join(' '));
}

run([
  '-y',
  '-f', 'lavfi',
  '-i', 'color=c=0xFFC845:s=1024x1024:d=1',
  '-i', face,
  '-filter_complex',
  '[1:v]scale=780:780:force_original_aspect_ratio=decrease[fg];[0:v][fg]overlay=(W-w)/2:(H-h)/2',
  '-frames:v', '1',
  join(resources, 'icon.png'),
]);

run([
  '-y',
  '-f', 'lavfi',
  '-i', 'color=c=0xF3F7F1:s=2732x2732:d=1',
  '-i', cute,
  '-filter_complex',
  '[1:v]scale=1400:1400:force_original_aspect_ratio=decrease[fg];[0:v][fg]overlay=(W-w)/2:(H-h)/2-40',
  '-frames:v', '1',
  join(resources, 'splash.png'),
]);

copyFileSync(join(resources, 'icon.png'), join(root, 'public/icon.png'));
copyFileSync(join(resources, 'splash.png'), join(root, 'resources/splash-dark.png'));

const iosIcon = join(root, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/oscar.g@example.net');
if (existsSync(dirname(iosIcon))) {
  copyFileSync(join(resources, 'icon.png'), iosIcon);
}

console.log('Wrote resources/icon.png, resources/splash.png, public/icon.png');
