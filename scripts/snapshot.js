// scripts/snapshot.js  -  copies the public content out of Firestore into files in the repo.
// Page views then cost zero Firestore reads: the pages read these files, not the database.
// Runs at every build (build.sh) and on a schedule (.github/workflows/snapshot.yml).
// If Firestore cannot be read (quota, network), the files already in the repo are kept.
// Writes: server/data/snapshot.json   decoded docs, used by the page renderers
//         server/data/raw.json        raw docs (long text removed), used by the sitemap
//         web/notifications.json      raw notifications, fetched by the bell icon in the header
const fs = require('fs'), path = require('path');
const PROJECT = process.env.FIREBASE_PROJECT_ID || 'eslam-atef-code-ai';
const KEY = process.env.FIREBASE_API_KEY || 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const root = path.join(__dirname, '..');

function val(f) {
  if (!f) return undefined;
  if ('stringValue' in f) return f.stringValue;
  if ('booleanValue' in f) return f.booleanValue;
  if ('integerValue' in f) return Number(f.integerValue);
  if ('doubleValue' in f) return f.doubleValue;
  if ('arrayValue' in f) return (f.arrayValue.values || []).map(val);
  if ('mapValue' in f) { const o = {}; const m = f.mapValue.fields || {}; for (const k in m) o[k] = val(m[k]); return o; }
  return undefined;
}
const obj = (fields) => { const o = {}; for (const k in fields) o[k] = val(fields[k]); return o; };
function slim(x) {
  if (Array.isArray(x)) return x.map(slim);
  if (x && typeof x === 'object') {
    const o = {};
    for (const k in x) o[k] = (k === 'stringValue' && typeof x[k] === 'string' && x[k].length > 1500) ? '' : slim(x[k]);
    return o;
  }
  return x;
}
async function fetchAll(col) {
  const docs = []; let token = '';
  for (let i = 0; i < 30; i++) {
    const r = await fetch(`${BASE}/${col}?pageSize=100&key=${KEY}${token ? '&pageToken=' + encodeURIComponent(token) : ''}`);
    if (!r.ok) throw new Error(col + ' ' + r.status);
    const j = await r.json();
    docs.push(...(j.documents || []));
    token = j.nextPageToken; if (!token) break;
  }
  return docs;
}
(async () => {
  const cols = ['articles', 'courses', 'lessons', 'notifications'];
  const raw = {};
  for (const c of cols) raw[c] = await fetchAll(c);
  if (!raw.articles.length || !raw.courses.length) throw new Error('articles or courses came back empty, keeping the old snapshot');
  const snap = { generatedAt: new Date().toISOString() };
  for (const c of cols) snap[c] = raw[c].map((d) => ({ ...obj(d.fields || {}), _id: d.name.split('/').pop(), _updated: d.updateTime }));
  // تعليم: the exams and the pieces pasted from the site. A read that fails keeps the copy the
  // previous snapshot already has, so one bad minute never empties the section.
  const SNAP_PATH = path.join(root, 'server/data/snapshot.json');
  let prev = {};
  try { prev = JSON.parse(fs.readFileSync(SNAP_PATH, 'utf8')); } catch (e) { prev = {}; }
  for (const c of ['exams', 'eduContent', 'games', 'tools']) {
    try {
      const docs = await fetchAll(c);
      snap[c] = docs.map((d) => ({ ...obj(d.fields || {}), _id: d.name.split('/').pop(), _updated: d.updateTime }));
      if (c === 'games' || c === 'tools') {
        // The code itself lives in Firebase Storage; the snapshot carries the link, not the body.
        snap[c].forEach((it) => { if (it.code) { it.hasCode = true; delete it.code; } });
      }
      if (c === 'exams') {
        // An exam is only served when its player and bank files are in the repo. A new one stays
        // in the panel as «قيد الإعداد» until they are committed.
        const dir = path.join(root, 'web/exams/files');
        snap.exams.forEach((e) => {
          e.hasFile = !!(e.file && fs.existsSync(path.join(dir, String(e.file) + '.html')));
        });
      }
    } catch (e) {
      snap[c] = Array.isArray(prev[c]) ? prev[c] : [];
      console.log('kept previous ' + c + ':', e.message);
    }
  }
  const rawSlim = {};
  for (const c of ['articles', 'courses', 'lessons']) rawSlim[c] = slim(raw[c]);
  const w = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(o)); };
  w(path.join(root, 'server/data/snapshot.json'), snap);
  w(path.join(root, 'server/data/raw.json'), rawSlim);
  w(path.join(root, 'web/notifications.json'), { documents: raw.notifications });
  console.log('snapshot:', cols.map((c) => c + '=' + raw[c].length).join(' '));
})().catch((e) => { console.log('snapshot skipped:', e.message); process.exit(0); });
