// Makes smaller copies of the site photos for responsive `srcset`s.
//
//   node scripts/responsive-images.mjs
//
// For every .webp under public/images (plus the still posters listed below) it writes
// name-480.webp and name-800.webp next to the original, for each width smaller than
// the original, and records them in src/data/imageVariants.json. Components read that
// file through src/components/responsive.js. Needs ffmpeg/ffprobe on PATH; it only runs
// when photos are added or changed, never as part of `npm run build`.
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { join, relative, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const WIDTHS = [480, 800];
const VARIANT = /-(\d+)\.webp$/;
// Video posters that are also shown as plain <img> elements.
const EXTRA = ['video/process-cliff-poster.webp'];

const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

const files = [
  ...walk(join(pub, 'images')).filter((p) => p.endsWith('.webp') && !VARIANT.test(p)),
  ...EXTRA.map((p) => join(pub, p)),
];

const width = (p) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width', '-of', 'csv=p=0', p]).toString().trim());

const manifest = {};
for (const file of files) {
  const w = width(file);
  const made = [];
  for (const target of WIDTHS.filter((t) => t < w * 0.9)) {
    const out = file.replace(/\.webp$/, `-${target}.webp`);
    if (!existsSync(out) || statSync(out).mtimeMs < statSync(file).mtimeMs) {
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', file, '-vf', `scale=${target}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', '80', out]);
    }
    // Keep a copy only when it is clearly lighter than the original.
    if (statSync(out).size > statSync(file).size * 0.9) { unlinkSync(out); continue; }
    made.push(target);
  }
  if (made.length) manifest['/' + relative(pub, file).split('\\').join('/')] = { w, variants: made };
}

writeFileSync(join(root, 'src/data/imageVariants.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`${Object.keys(manifest).length} images have smaller variants`);
