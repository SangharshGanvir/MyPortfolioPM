// Converts the source screenshots in design-assets/ into web-ready WebP files in public/.
//
//   design-assets/talent-ai/01-dashboard.png
//     -> public/talent-ai/01-dashboard.webp         (max 1600px wide, for the full view)
//     -> public/talent-ai/thumbs/01-dashboard.webp  (640px wide, for cards, previews and the gallery strip)
//
// Run with `npm run images` after adding or replacing a screenshot. Files whose output is
// newer than the source are skipped; pass --force to rebuild everything.
import sharp from 'sharp';
import { readdirSync, statSync, mkdirSync, existsSync } from 'node:fs';
import { join, relative, dirname, basename, extname } from 'node:path';

const SRC = 'design-assets';
const OUT = 'public';
const FULL_WIDTH = 1600;
const THUMB_WIDTH = 640;
const force = process.argv.includes('--force');
// Kept out of public/: unedited originals and the résumé source (with its private folder).
const SKIP_DIRS = new Set(['originals', 'resume']);

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (!statSync(path).isDirectory()) return [path];
    return SKIP_DIRS.has(name) ? [] : walk(path);
  });

const isNewer = (out, src) => !force && existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs;

let before = 0;
let after = 0;
let built = 0;
for (const src of walk(SRC).filter((f) => /\.(png|jpe?g)$/i.test(f))) {
  const rel = relative(SRC, src);
  const name = basename(rel, extname(rel)) + '.webp';
  const full = join(OUT, dirname(rel), name);
  const thumb = join(OUT, dirname(rel), 'thumbs', name);

  if (!isNewer(full, src) || !isNewer(thumb, src)) {
    mkdirSync(dirname(thumb), { recursive: true });
    await sharp(src).resize({ width: FULL_WIDTH, withoutEnlargement: true }).webp({ quality: 82, effort: 5 }).toFile(full);
    await sharp(src).resize({ width: THUMB_WIDTH, withoutEnlargement: true }).webp({ quality: 75, effort: 5 }).toFile(thumb);
    built++;
  }
  before += statSync(src).size;
  after += statSync(full).size;
}

const mb = (n) => (n / 1048576).toFixed(1) + ' MB';
console.log(`${built} image(s) converted. Full-size: ${mb(before)} of PNG -> ${mb(after)} of WebP.`);
