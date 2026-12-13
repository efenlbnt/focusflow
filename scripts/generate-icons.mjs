// Uygulama ikonlarını assets/icon/*.svg kaynaklarından assets/images/*.png dosyalarına çevirir.
// sharp projeye bağımlılık olarak eklenmedi; tek seferlik kurup yolunu verin:
//   mkdir -p /tmp/sharp && (cd /tmp/sharp && npm init -y && npm i sharp)
//   SHARP_DIR=/tmp/sharp node scripts/generate-icons.mjs
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const sharpDir = process.env.SHARP_DIR ?? root;
const sharp = createRequire(join(sharpDir, 'noop.js'))('sharp');

const INDIGO = '#4353C9';
const jobs = [
  ['icon', 'icon', 1024],
  ['foreground', 'android-icon-foreground', 1024],
  ['monochrome', 'android-icon-monochrome', 1024],
  ['splash', 'splash-icon', 1024],
  ['splash-dark', 'splash-icon-dark', 1024],
  ['icon', 'favicon', 48],
];

for (const [src, out, size] of jobs) {
  const svg = readFileSync(join(root, 'assets/icon', `${src}.svg`));
  let img = sharp(svg, { density: 384 }).resize(size, size);
  if (src === 'icon') img = img.flatten({ background: INDIGO });
  await img.png().toFile(join(root, 'assets/images', `${out}.png`));
}
await sharp({ create: { width: 1024, height: 1024, channels: 3, background: INDIGO } })
  .png()
  .toFile(join(root, 'assets/images/android-icon-background.png'));
console.log('done');
