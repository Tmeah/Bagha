// Guards the App Store submission pack: native config, privacy manifest,
// icon, launch screen, public pages, listing limits and screenshots.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const png = (p) => {
  const b = readFileSync(join(root, p));
  expect(b.toString('latin1', 1, 4)).toBe('PNG');
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), colorType: b[25], bytes: b.length };
};
const plistBool = (xml, key) => {
  const m = xml.match(new RegExp(`<key>${key}</key>\\s*<(true|false)/>`));
  return m ? m[1] === 'true' : undefined;
};

describe('iOS native project', () => {
  it('has a 1024x1024 opaque App Store icon referenced by Contents.json', () => {
    const dir = 'ios/App/App/Assets.xcassets/AppIcon.appiconset';
    const contents = JSON.parse(read(dir + '/Contents.json'));
    const icon = contents.images.find((i) => i.size === '1024x1024');
    expect(icon && icon.filename).toBeTruthy();
    const p = png(dir + '/' + icon.filename);
    expect([p.w, p.h]).toEqual([1024, 1024]);
    // 2 = RGB, 0 = greyscale: no alpha channel (App Store rejects transparent icons).
    expect([0, 2]).toContain(p.colorType);
  });

  it('launch screen background is #F3F7F1', () => {
    const sb = read('ios/App/App/Base.lproj/LaunchScreen.storyboard');
    const m = sb.match(/key="backgroundColor" red="([\d.]+)" green="([\d.]+)" blue="([\d.]+)"/);
    expect(m).toBeTruthy();
    expect(m.slice(1, 4).map((v) => Math.round(Number(v) * 255))).toEqual([0xf3, 0xf7, 0xf1]);
  });

  it('Info.plist declares exempt encryption and arm64', () => {
    const plist = read('ios/App/App/Info.plist');
    expect(plistBool(plist, 'ITSAppUsesNonExemptEncryption')).toBe(false);
    expect(plist).toMatch(/<key>UIRequiredDeviceCapabilities<\/key>\s*<array>\s*<string>arm64<\/string>/);
    expect(plist).not.toMatch(/NSMicrophoneUsageDescription|NSUserTrackingUsageDescription/);
  });

  it('privacy manifest: no tracking, no collected data, updater APIs declared', () => {
    const x = read('ios/App/App/PrivacyInfo.xcprivacy');
    expect(plistBool(x, 'NSPrivacyTracking')).toBe(false);
    expect(x).toMatch(/<key>NSPrivacyTrackingDomains<\/key>\s*<array\/>/);
    expect(x).toMatch(/<key>NSPrivacyCollectedDataTypes<\/key>\s*<array\/>/);
    for (const [api, reason] of [
      ['UserDefaults', 'CA92.1'],
      ['FileTimestamp', 'C617.1'],
      ['DiskSpace', 'E174.1'],
      ['SystemBootTime', '35F9.1'],
    ]) {
      expect(x).toMatch(new RegExp(`NSPrivacyAccessedAPICategory${api}</string>\\s*<key>NSPrivacyAccessedAPITypeReasons</key>\\s*<array>\\s*<string>${reason.replace('.', '\\.')}</string>`));
    }
  });

  it('capacitor configs agree: edge-to-edge #F3F7F1, light status bar overlay, self-hosted OTA', () => {
    const a = JSON.parse(read('capacitor.config.json'));
    const b = JSON.parse(read('ios/App/App/capacitor.config.json'));
    for (const c of [a, b]) {
      expect(c.appId).toBe('com.tmeah.bagha');
      expect(c.ios.contentInset).toBe('never');
      expect(c.ios.backgroundColor).toBe('#F3F7F1');
      expect(c.backgroundColor).toBe('#F3F7F1');
      expect(c.plugins.StatusBar).toMatchObject({ style: 'LIGHT', overlaysWebView: true });
      expect(c.plugins.CapacitorUpdater.updateUrl).toBe('https://ota.baseerah.ai/update/bagha');
      expect(c.plugins.CapacitorUpdater.statsUrl).toBe('');
    }
    expect(b.plugins).toEqual(a.plugins);
  });
});

describe('public pages (docs/)', () => {
  const pages = ['index.html', 'privacy.html', 'support.html'];
  it.each(pages)('%s has the contact email, no placeholders and no third-party resources', (p) => {
    const html = read('docs/' + p);
    expect(html).toContain('mailto:tausifmeah01@gmail.com');
    expect(html).not.toMatch(/\[[^\]]*(add|todo|tbd|placeholder)[^\]]*\]|class="todo"/i);
    expect(html).not.toMatch(/<script|<iframe|googletagmanager|google-analytics|fonts\.googleapis/i);
    for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      const ref = m[1];
      if (/^(mailto:|#)/.test(ref)) continue;
      expect(ref, `${p} must only load local files`).not.toMatch(/^https?:/);
      expect(existsSync(join(root, 'docs', ref.split('#')[0])), `${p} -> ${ref}`).toBe(true);
    }
  });

  it('privacy policy is dated and discloses the update check', () => {
    const html = read('docs/privacy.html');
    expect(html).toContain('Last updated 18 December 2026');
    expect(html).toContain('ota.baseerah.ai');
    expect(html).toMatch(/random install number/);
  });
});

describe('App Store listing limits', () => {
  const md = read('docs/ios/APP_STORE_LISTING.md').replace(/\r/g, '');
  const len = (s) => [...s].length;
  const cell = (label) => md.match(new RegExp(`\\| ${label} \\| \\*\\*(.+?)\\*\\* \\|`))[1];

  it('name ≤30 and subtitle ≤30', () => {
    expect(len(cell('App name'))).toBeLessThanOrEqual(30);
    expect(len(cell('Subtitle'))).toBeLessThanOrEqual(30);
  });

  it('promotional text ≤170', () => {
    const promo = md.split('## Promotional text (≤170)')[1].match(/^> (.+)$/m)[1];
    expect(len(promo)).toBeLessThanOrEqual(170);
    expect(md).toContain(`**${len(promo)} / 170 characters.**`);
  });

  it('keywords ≤100, no spaces, no repeats of name or subtitle words', () => {
    const kw = md.split('## Keywords')[1].match(/```\n(.+)\n```/)[1];
    expect(len(kw)).toBeLessThanOrEqual(100);
    expect(md).toContain(`**${len(kw)} / 100 characters.**`);
    expect(kw).not.toMatch(/\s/);
    const used = `${cell('App name')} ${cell('Subtitle')}`.toLowerCase().match(/[a-z]+/g);
    for (const k of kw.split(',')) expect(used).not.toContain(k);
  });

  it('listing and review notes have no stale placeholders', () => {
    for (const f of ['docs/ios/APP_STORE_LISTING.md', 'docs/ios/REVIEW_NOTES.md']) {
      expect(read(f)).not.toMatch(/\[(support email|TODO|TBD)|to add before publishing/i);
    }
  });
});

describe('App Store screenshots', () => {
  const sizes = { '6.9in': [1320, 2868], '6.5in': [1284, 2778] };
  it.each(Object.entries(sizes))('%s set is complete and exactly %j', (dir, [w, h]) => {
    const base = 'docs/app-store/screenshots/' + dir;
    const files = readdirSync(join(root, base)).filter((f) => f.endsWith('.png'));
    expect(files.length).toBeGreaterThanOrEqual(3);
    expect(files.length).toBeLessThanOrEqual(10);
    for (const f of files) {
      const p = png(base + '/' + f);
      expect([p.w, p.h], f).toEqual([w, h]);
      expect(p.bytes, f).toBeGreaterThan(20000);
    }
  });
});
