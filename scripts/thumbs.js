// scripts/thumbs.js  -  run after the build. Makes small WebP copies of the big card images.
// Originals stay untouched. Output: <outDir>/t/<same path>.webp  (served as /t/...)
// Usage: node scripts/thumbs.js [outDir]   (default build/web)
const fs = require('fs'), path = require('path');
let sharp; try { sharp = require('sharp'); } catch (e) { console.log('thumbs: sharp missing, skipping'); process.exit(0); }
const out = process.argv[2] || 'build/web';
const jobs = [];
function walk(dir, rel, pick) {
  if (!fs.existsSync(dir)) return;
  for (const n of fs.readdirSync(dir)) {
    const p = path.join(dir, n), r = rel + '/' + n;
    if (fs.statSync(p).isDirectory()) walk(p, r, pick); else if (pick(n, r)) jobs.push([p, r]);
  }
}
// Article cover images (first image of each article) and every course/hero/logo image.
walk(path.join(out, 'images/articles'), 'images/articles', (n) => /^1\.(png|jpe?g|webp)$/i.test(n));
walk(path.join(out, 'assets/assets/images/courses'), 'assets/images/courses', (n) => /\.(png|jpe?g|webp)$/i.test(n));
for (const f of ['hero_classroom.jpg', 'logo.jpeg', 'islam.webp']) {
  const p = path.join(out, 'assets/assets/images', f);
  if (fs.existsSync(p)) jobs.push([p, 'assets/images/' + f]);
}
(async () => {
  let n = 0, saved = 0;
  for (const [src, rel] of jobs) {
    const dst = path.join(out, 't', rel.replace(/\.(png|jpe?g|webp)$/i, '.webp'));
    const w = /hero_/.test(rel) ? 1000 : /logo/.test(rel) ? 96 : /islam/.test(rel) ? 280 : 640;
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    try {
      await sharp(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: 72 }).toFile(dst);
      n++; saved += fs.statSync(src).size - fs.statSync(dst).size;
    } catch (e) { console.log('thumbs: failed', rel, e.message); }
  }
  console.log(`thumbs: ${n}/${jobs.length} made, ${(saved / 1048576).toFixed(1)} MB smaller`);
})();
