import { readFile, writeFile } from 'node:fs/promises';

const manifestPath = 'android/app/src/main/AndroidManifest.xml';
let manifest = await readFile(manifestPath, 'utf8');

if (!manifest.includes('android:name=".MainActivity"')) {
  throw new Error('Could not find Capacitor MainActivity in AndroidManifest.xml');
}

manifest = manifest.replace(
  /<activity\\b([^>]*android:name="\\.MainActivity"[^>]*)>/,
  (match, attributes) => {
    if (/android:screenOrientation=/.test(attributes)) {
      return match.replace(/android:screenOrientation="[^"]*"/, 'android:screenOrientation="landscape"');
    }
    return `<activity${attributes} android:screenOrientation="landscape">`;
  }
);

await writeFile(manifestPath, manifest);
console.log('Configured Android MainActivity for landscape orientation.');
