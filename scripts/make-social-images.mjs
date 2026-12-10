// Generates the app icons and the link-preview (Open Graph) image in public/.
// Rerun with `node scripts/make-social-images.mjs` after changing the logo,
// hero photo, name or title.
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const BLUE = '#135bec';
const NAME = 'Sangharsh G Ganvir';
const TITLE = 'Sr. Product Designer';
const TAGLINE = 'UX strategy · Design systems · Enterprise products';
const URL = 'sangharshganvir.netlify.app';
const FONT = "Inter, 'Segoe UI', Arial, sans-serif";

// --- Icons -------------------------------------------------------------------
const logo = readFileSync('public/favicon.svg');
for (const size of [192, 512]) {
  await sharp(logo, { density: (72 * size) / 100 }).resize(size, size).png().toFile(`public/android-chrome-${size}x${size}.png`);
}

// Maskable / Apple icons are full-bleed squares: the platform applies its own mask,
// so the letters sit well inside the central safe zone.
const square = (size) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
    <rect width="100" height="100" fill="${BLUE}"/>
    <text x="50" y="62" font-family="${FONT}" font-size="34" font-weight="700" fill="#fff" text-anchor="middle">SG</text>
  </svg>`);
await sharp(square(512)).png().toFile('public/maskable-512x512.png');
await sharp(square(180)).png().toFile('public/apple-touch-icon.png');

// --- Open Graph image (1200x630) ----------------------------------------------
const W = 1200;
const H = 630;
const PHOTO_W = 380;
const PHOTO_H = 506;
const radius = 24;

const photo = await sharp('public/hero-image.jpeg')
  .resize(PHOTO_W, PHOTO_H, { fit: 'cover', position: 'attention' })
  .composite([{
    input: Buffer.from(`<svg width="${PHOTO_W}" height="${PHOTO_H}"><rect width="${PHOTO_W}" height="${PHOTO_H}" rx="${radius}" fill="#fff"/></svg>`),
    blend: 'dest-in',
  }])
  .png()
  .toBuffer();

const background = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="glow" cx="0.85" cy="0.1" r="0.9">
      <stop offset="0" stop-color="${BLUE}" stop-opacity="0.35"/>
      <stop offset="1" stop-color="${BLUE}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="#0a0a0a"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <rect x="80" y="190" width="56" height="6" rx="3" fill="${BLUE}"/>
  <text x="80" y="275" font-family="${FONT}" font-size="64" font-weight="800" fill="#ffffff">${NAME}</text>
  <text x="80" y="345" font-family="${FONT}" font-size="40" font-weight="600" fill="#5b8cf5">${TITLE}</text>
  <text x="80" y="410" font-family="${FONT}" font-size="26" fill="#9ca3af">${TAGLINE}</text>
  <text x="80" y="530" font-family="${FONT}" font-size="22" fill="#6b7280">${URL}</text>
  <rect x="${W - 80 - PHOTO_W - 1}" y="${(H - PHOTO_H) / 2 - 1}" width="${PHOTO_W + 2}" height="${PHOTO_H + 2}" rx="${radius + 1}" fill="#2a2a2a"/>
</svg>`);

await sharp(background)
  .composite([{ input: photo, left: W - 80 - PHOTO_W, top: (H - PHOTO_H) / 2 }])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile('public/og-image.jpg');

console.log('Wrote android-chrome-192x192.png, android-chrome-512x512.png, maskable-512x512.png, apple-touch-icon.png, og-image.jpg');
