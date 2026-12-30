/**
 * Generates Apple iOS Configuration Profiles (.mobileconfig) for Anchit Games
 * and Anchit Movies into www/downloads/. Tapping the link in Safari installs
 * a full-screen standalone app icon on the iPhone/iPad Home Screen with no
 * App Store or 7-day sideload expiry. Fixed UUIDs ensure reinstalling updates
 * the existing profile cleanly.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const APPS = [
  {
    filename: 'anchit-games.mobileconfig',
    label: 'Anchit Games',
    displayName: 'Anchit Games app',
    description: 'Adds Anchit Games (29 playable 3D and arcade browser games) to your home screen as a full-screen app.',
    url: 'https://anchit-tandon.com/games?app=webclip',
    identifier: 'com.anchittandon.games',
    profileUuid: '7D4A1F82-3B6E-4A91-8C12-9F0E2B4D6A11',
    clipUuid: 'C8E2B519-9A41-4F73-B604-2D8A7E3C1F22',
  },
  {
    filename: 'anchit-movies.mobileconfig',
    label: 'Anchit Movies',
    displayName: 'Anchit Movies app',
    description: 'Adds Anchit Movies (AI-produced short films and screenplays) to your home screen as a full-screen app.',
    url: 'https://anchit-tandon.com/movies?app=webclip',
    identifier: 'com.anchittandon.movies',
    profileUuid: '9B2E5C41-8D13-4E62-A745-1C3F6B8E9D33',
    clipUuid: 'E4F7A290-6C28-4B15-9E81-5A2D4F7C8E44',
  },
];

function renderWebClipXml(app, iconBase64) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>PayloadContent</key><array><dict>
<key>PayloadType</key><string>com.apple.webClip.managed</string>
<key>PayloadVersion</key><integer>1</integer>
<key>PayloadIdentifier</key><string>${app.identifier}.webclip</string>
<key>PayloadUUID</key><string>${app.clipUuid}</string>
<key>PayloadDisplayName</key><string>${app.label}</string>
<key>URL</key><string>${app.url}</string>
<key>Label</key><string>${app.label}</string>
<key>Icon</key><data>${iconBase64}</data>
<key>FullScreen</key><true/>
<key>IgnoreManifestScope</key><true/>
<key>IsRemovable</key><true/>
<key>Precomposed</key><true/>
</dict></array>
<key>PayloadType</key><string>Configuration</string>
<key>PayloadVersion</key><integer>1</integer>
<key>PayloadIdentifier</key><string>${app.identifier}</string>
<key>PayloadUUID</key><string>${app.profileUuid}</string>
<key>PayloadDisplayName</key><string>${app.displayName}</string>
<key>PayloadDescription</key><string>${app.description}</string>
<key>PayloadOrganization</key><string>Anchit Tandon</string>
<key>PayloadRemovalDisallowed</key><false/>
</dict></plist>
`;
}

export async function buildWebClips(rootDir, wwwDir) {
  const iconBuf = await readFile(join(rootDir, 'icons', 'icon-512.png'));
  const iconBase64 = iconBuf.toString('base64');
  const outDir = join(wwwDir, 'downloads');
  await mkdir(outDir, { recursive: true });
  for (const app of APPS) {
    await writeFile(join(outDir, app.filename), renderWebClipXml(app, iconBase64), 'utf8');
  }
  console.log(`[webclips] wrote ${APPS.length} iOS profiles -> www/downloads/`);
}
