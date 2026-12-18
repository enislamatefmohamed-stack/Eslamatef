// api/_lib/fstore.js  -  Firestore REST helpers shared by the public pages and the admin panel.
// Reads use the public API key (the rules allow public read on the content collections); writes
// are made with a caller's ID token so the Firestore rules decide who may change what.
const PROJECT = process.env.FIREBASE_PROJECT_ID || 'eslam-atef-code-ai';
const KEY = process.env.FIREBASE_API_KEY || 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

function val(f) {
  if (!f) return null;
  if (f.stringValue !== undefined) return f.stringValue;
  if (f.integerValue !== undefined) return Number(f.integerValue);
  if (f.doubleValue !== undefined) return f.doubleValue;
  if (f.booleanValue !== undefined) return f.booleanValue;
  if (f.timestampValue !== undefined) return f.timestampValue;
  if (f.arrayValue !== undefined) return (f.arrayValue.values || []).map(val);
  if (f.mapValue !== undefined) return obj(f.mapValue.fields || {});
  return null;
}
function obj(fields) {
  const o = {};
  for (const k in fields || {}) o[k] = val(fields[k]);
  return o;
}
function enc(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  if (typeof v === 'object') { const f = {}; for (const k in v) f[k] = enc(v[k]); return { mapValue: { fields: f } }; }
  return { stringValue: String(v) };
}
const fieldsOf = (o) => { const f = {}; for (const k in o) f[k] = enc(o[k]); return f; };

// Every document of a collection, flattened to plain objects. Never throws: a failed read
// returns the last good answer, or [] so a page can fall back to its built-in data.
// One small in-memory cache per collection keeps the Firestore read count low: a warm function
// answers every page in the window from memory, and a failed read never blanks a page.
const LIST_TTL_MS = 60 * 1000;
const listCache = new Map();
async function list(col) {
  const hit = listCache.get(col);
  if (hit && Date.now() - hit.at < LIST_TTL_MS) return hit.rows;
  const out = [];
  let token = '';
  let ok = true;
  try {
    for (let i = 0; i < 20; i++) {
      const url = `${BASE}/${col}?pageSize=300&key=${KEY}${token ? '&pageToken=' + encodeURIComponent(token) : ''}`;
      const r = await fetch(url);
      if (!r.ok) { ok = false; break; }
      const j = await r.json();
      for (const d of j.documents || []) { const o = obj(d.fields || {}); o._id = d.name.split('/').pop(); out.push(o); }
      token = j.nextPageToken;
      if (!token) break;
    }
  } catch (e) { ok = false; }
  if (!ok) return hit ? hit.rows : out;
  listCache.set(col, { at: Date.now(), rows: out });
  return out;
}

// Writes with the caller's token: [{col, id, data}] -> {ok, status, body}
async function writeAll(items, idToken) {
  const writes = items.map((it) => ({
    update: { name: `projects/${PROJECT}/databases/(default)/documents/${it.col}/${it.id}`, fields: fieldsOf(it.data) },
  }));
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + idToken },
    body: JSON.stringify({ writes }),
  });
  const text = await r.text();
  return { ok: r.ok, status: r.status, body: text.slice(0, 300) };
}

module.exports = { PROJECT, KEY, BASE, list, obj, val, enc, fieldsOf, writeAll };
