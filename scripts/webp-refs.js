// scripts/webp-refs.js  -  keep the content snapshot pointing at the WebP images.
// The pages read server/data/snapshot.json, which scripts/snapshot.js rewrites from
// Firestore on every build, and Firestore still stores the old .png paths. This step
// points every image path in that snapshot at the .webp file. It only touches paths
// that go through an images/ folder, so an unrelated .png (or an external URL) is
// left alone, and the two files that are still PNG are kept as they are.
// Runs after snapshot.js in build.sh; safe to run twice.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');

const PNG_KEEP = new Set(['images/articles/37/4.png', 'images/articles/47/2.png']);

function fixRef(m) {
  if (!/(^|\/)images\//.test(m)) return m;
  if (PNG_KEEP.has(m.replace(/^\/+/, ''))) return m;
  return m.replace(/\.png$/i, '.webp');
}

function rewriteText(text) {
  let n = 0;
  const out = String(text).replace(/[^\s"'`()<>,[\]{}=|;\\]*\.png/gi, (m) => {
    const r = fixRef(m);
    if (r !== m) n++;
    return r;
  });
  return [out, n];
}

const FILES = ['server/data/snapshot.json', 'server/data/raw.json', 'web/notifications.json'];
let total = 0;
for (const f of FILES) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) continue;
  const src = fs.readFileSync(p, 'utf8');
  const [out, n] = rewriteText(src);
  if (n && out !== src) fs.writeFileSync(p, out);
  total += n;
  console.log(`webp-refs: ${f} ${n} rewritten`);
}
console.log(`webp-refs: ${total} image paths point at WebP now`);
