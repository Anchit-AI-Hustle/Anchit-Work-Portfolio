#!/usr/bin/env node
/**
 * Configures the Capacitor Android & iOS native shell for a dedicated app
 * target (games or movies), following The-Third-Eye's live-URL shell pattern:
 *   node scripts/configure-mobile-app.mjs --app=games
 *   node scripts/configure-mobile-app.mjs --app=movies
 *
 * Updates capacitor.config.json, Android applicationId/app_name/signingConfig,
 * and iOS Info.plist display name & bundle identifier before `npx cap sync`.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const TARGETS = {
  games: {
    appId: 'com.anchittandon.games',
    appName: 'Anchit Games',
    url: 'https://anchit-tandon.com/games',
    bg: '#0F0D0A',
  },
  movies: {
    appId: 'com.anchittandon.movies',
    appName: 'Anchit Movies',
    url: 'https://anchit-tandon.com/movies',
    bg: '#0A0908',
  },
};

const appArg = process.argv.find((a) => a.startsWith('--app='))?.split('=')[1];
const target = TARGETS[appArg];
if (!target) {
  console.error('Usage: node scripts/configure-mobile-app.mjs --app=games|movies');
  process.exit(1);
}

// 1. Ensure minimal www/ exists for `npx cap sync` (shell loads live server.url)
const wwwDir = join(ROOT, 'www');
await mkdir(wwwDir, { recursive: true });
if (!existsSync(join(wwwDir, 'index.html'))) {
  await writeFile(
    join(wwwDir, 'index.html'),
    `<!doctype html><meta charset="utf-8"><title>${target.appName}</title><body style="background:${target.bg};color:#FBF5EC;font-family:system-ui;display:grid;place-items:center;min-height:100vh">Loading ${target.appName}...</body>\n`
  );
}

// 2. Write capacitor.config.json with live server.url
const capPath = join(ROOT, 'capacitor.config.json');
const cap = JSON.parse(await readFile(capPath, 'utf8'));
cap.appId = target.appId;
cap.appName = target.appName;
cap.webDir = 'www';
cap.server = {
  url: process.env.CAP_SERVER_URL || target.url,
  cleartext: false,
  androidScheme: 'https',
  allowNavigation: ['anchit-tandon.com', '*.anchit-tandon.com'],
};
cap.backgroundColor = target.bg;
if (cap.android) cap.android.backgroundColor = target.bg;
if (cap.ios) cap.ios.backgroundColor = target.bg;
await writeFile(capPath, JSON.stringify(cap, null, 2) + '\n');

// 3. Patch Android applicationId, signingConfigs (from env), and app_name
const gradlePath = join(ROOT, 'android', 'app', 'build.gradle');
if (existsSync(gradlePath)) {
  let gradle = await readFile(gradlePath, 'utf8');
  gradle = gradle.replace(/applicationId\s+"[^"]+"/, `applicationId "${target.appId}"`);
  if (!gradle.includes('signingConfigs')) {
    gradle = gradle.replace(
      /buildTypes\s*\{/,
      `signingConfigs {\n        release {\n            def ks = System.getenv("ANDROID_KEYSTORE_PATH")\n            if (ks) {\n                storeFile file(ks)\n                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")\n                keyAlias System.getenv("ANDROID_KEY_ALIAS")\n                keyPassword System.getenv("ANDROID_KEY_PASSWORD")\n            }\n        }\n    }\n    buildTypes {`
    );
    gradle = gradle.replace(
      /release\s*\{/,
      `release {\n            signingConfig System.getenv("ANDROID_KEYSTORE_PATH") ? signingConfigs.release : signingConfigs.debug`
    );
  }
  await writeFile(gradlePath, gradle);
}

const stringsPath = join(ROOT, 'android', 'app', 'src', 'main', 'res', 'values', 'strings.xml');
if (existsSync(stringsPath)) {
  let xml = await readFile(stringsPath, 'utf8');
  xml = xml
    .replace(/<string name="app_name">[^<]*<\/string>/, `<string name="app_name">${target.appName}</string>`)
    .replace(/<string name="title_activity_main">[^<]*<\/string>/, `<string name="title_activity_main">${target.appName}</string>`)
    .replace(/<string name="package_name">[^<]*<\/string>/, `<string name="package_name">${target.appId}</string>`)
    .replace(/<string name="custom_url_scheme">[^<]*<\/string>/, `<string name="custom_url_scheme">${target.appId}</string>`);
  await writeFile(stringsPath, xml);
}

// 4. Patch iOS Info.plist & project bundle identifier
const plistPath = join(ROOT, 'ios', 'App', 'App', 'Info.plist');
if (existsSync(plistPath)) {
  let plist = await readFile(plistPath, 'utf8');
  plist = plist.replace(
    /(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/,
    `$1${target.appName}$2`
  );
  await writeFile(plistPath, plist);
}

const pbxPath = join(ROOT, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj');
if (existsSync(pbxPath)) {
  let pbx = await readFile(pbxPath, 'utf8');
  pbx = pbx.replace(/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${target.appId};`);
  await writeFile(pbxPath, pbx);
}

console.log(`[mobile-app] Configured Capacitor shell for ${target.appName} (${target.appId}) -> ${cap.server.url}`);
