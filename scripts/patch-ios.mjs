import { readFileSync, writeFileSync, existsSync, copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const plistPath = join(root, 'ios/App/App/Info.plist');
const pbx = join(root, 'ios/App/App.xcodeproj/project.pbxproj');
const iconSrc = join(root, 'resources/icon.png');
const splashSrc = join(root, 'resources/splash.png');

if (!existsSync(plistPath)) {
  console.error('ios project not generated yet');
  process.exit(1);
}

let plist = readFileSync(plistPath, 'utf8');

function setPlist(key, xml) {
  const re = new RegExp(`<key>${key}</key>[\\s\\S]*?(<key>|</dict>)`);
  if (plist.includes(`<key>${key}</key>`)) {
    plist = plist.replace(re, `<key>${key}</key>\n    ${xml}\n    $1`);
  } else {
    plist = plist.replace('</dict>\n</plist>', `    <key>${key}</key>\n    ${xml}\n</dict>\n</plist>`);
  }
}

if (!plist.includes('ITSAppUsesNonExemptEncryption')) {
  plist = plist.replace('</dict>\n</plist>', `  <key>ITSAppUsesNonExemptEncryption</key>\n  <false/>\n</dict>\n</plist>`);
}
if (!plist.includes('UISupportedInterfaceOrientations')) {
  plist = plist.replace(
    '</dict>\n</plist>',
    `  <key>UISupportedInterfaceOrientations</key>\n  <array>\n    <string>UIInterfaceOrientationPortrait</string>\n  </array>\n  <key>UISupportedInterfaceOrientations~ipad</key>\n  <array>\n    <string>UIInterfaceOrientationPortrait</string>\n  </array>\n</dict>\n</plist>`
  );
} else {
  plist = plist.replace(
    /<key>UISupportedInterfaceOrientations<\/key>\s*<array>[\s\S]*?<\/array>/,
    `<key>UISupportedInterfaceOrientations</key>\n  <array>\n    <string>UIInterfaceOrientationPortrait</string>\n  </array>`
  );
}
writeFileSync(plistPath, plist);

if (existsSync(pbx)) {
  let proj = readFileSync(pbx, 'utf8');
  proj = proj.replace(/TARGETED_DEVICE_FAMILY = "[^"]+";/g, 'TARGETED_DEVICE_FAMILY = "1";');
  proj = proj.replace(/INFOPLIST_KEY_CFBundleDisplayName = [^;]+;/g, 'INFOPLIST_KEY_CFBundleDisplayName = Bagha;');
  if (process.env.ASC_TEAM_ID) {
    const team = process.env.ASC_TEAM_ID;
    proj = proj.replace(/DEVELOPMENT_TEAM = [^;]+;/g, `DEVELOPMENT_TEAM = ${team};`);
    if (!proj.includes('DEVELOPMENT_TEAM')) {
      proj = proj.replace(/PRODUCT_BUNDLE_IDENTIFIER = com\.tmeah\.bagha;/g, `PRODUCT_BUNDLE_IDENTIFIER = com.tmeah.bagha;\n\t\t\t\tDEVELOPMENT_TEAM = ${team};`);
    }
  }
  writeFileSync(pbx, proj);
}

const iconDir = join(root, 'ios/App/App/Assets.xcassets/AppIcon.appiconset');
if (existsSync(iconDir) && existsSync(iconSrc)) {
  copyFileSync(iconSrc, join(iconDir, 'oscar.g@example.net'));
  writeFileSync(
    join(iconDir, 'Contents.json'),
    JSON.stringify(
      {
        images: [{ filename: 'oscar.g@example.net', idiom: 'universal', platform: 'ios', size: '1024x1024' }],
        info: { author: 'xcode', version: 1 },
      },
      null,
      2
    )
  );
}

const splashDir = join(root, 'ios/App/App/Assets.xcassets/Splash.imageset');
if (existsSync(dirname(splashDir)) && existsSync(splashSrc)) {
  mkdirSync(splashDir, { recursive: true });
  copyFileSync(splashSrc, join(splashDir, 'splash.png'));
}

console.log('Patched iOS Info.plist, signing, icon');
