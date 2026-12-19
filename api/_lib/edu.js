// api/_lib/edu.js  -  the write side of «تعليم»: one POST from the add form on the site.
// The caller's Firebase ID token decides who may write: an admin account, or a user whose
// users/{uid}.perms.exams.add (or .edit) is true — the same grid the admin panel shows. The HTML
// is scrubbed here before it is stored, and Firestore rules check the same shape again.
const { PROJECT, KEY } = require('./site');
const { sanitizeHtml } = require('./sanitize');

const AUTH = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${KEY}`;
const ADMIN_ROLES = ['admin', 'مدير'];
const DEFAULT_ALLOW = ['en.islam.atef.mohamed@gmail.com', 'islam.atef.sec@gmail.com', 'islamatef01016834012@gmail.com'];
const SECTIONS = ['lessons', 'reviews', 'books', 'exams', 'ratings'];
const GRADES = (() => {
  try { return (require('../../server/data/exams.json').grades || []).map((g) => g.slug); } catch (e) { return []; }
})();
const MAX_HTML = 200000;

async function readJson(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (e) { return {}; }
}

async function userOf(idToken) {
  try {
    const r = await fetch(AUTH, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
    const j = await r.json();
    return (j && j.users && j.users[0]) || null;
  } catch (e) { return null; }
}

async function userDoc(uid, idToken, section) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/users/${uid}?key=${KEY}`;
  let r = await fetch(url, { headers: { Authorization: 'Bearer ' + idToken } });
  if (!r.ok) r = await fetch(url);
  if (!r.ok) return null;
  const j = await r.json();
  const f = j.fields || {};
  const perms = (f.perms && f.perms.mapValue && f.perms.mapValue.fields) || {};
  const row = (perms[section || 'exams'] && perms[section || 'exams'].mapValue && perms[section || 'exams'].mapValue.fields) || {};
  const on = (k) => !!(row[k] && row[k].booleanValue === true);
  return {
    role: String((f.role && f.role.stringValue) || '').trim(),
    canAdd: on('add') || on('edit'),
    can: { add: on('add') || on('edit'), edit: on('edit'), delete: on('delete') },
  };
}

// {ok:true, can:true|false} for the button, and the same answer gates every save below.
// section is the perms row (exams / games / tools), action is add / edit / delete.
async function canWrite(idToken, section, action) {
  const sec = section || 'exams';
  const act = action || 'add';
  const u = await userOf(idToken);
  if (!u) return { ok: false, status: 401, error: 'جلسة غير صالحة' };
  const allow = DEFAULT_ALLOW.concat((process.env.ADMIN_EMAILS || '').split(',')).map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (u.email && allow.includes(String(u.email).toLowerCase())) return { ok: true, can: true, uid: u.localId, email: u.email };
  const doc = await userDoc(u.localId, idToken, sec).catch(() => null);
  const admin = !!doc && ADMIN_ROLES.includes(doc.role);
  return { ok: true, can: admin || (!!doc && doc.can[act]), uid: u.localId, email: u.email || '' };
}

function encVal(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encVal) } };
  if (typeof v === 'object') { const f = {}; for (const k in v) f[k] = encVal(v[k]); return { mapValue: { fields: f } }; }
  return { stringValue: String(v) };
}
function fields(o) {
  const f = {};
  for (const k in o) f[k] = encVal(o[k]);
  return f;
}

async function save(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const body = await readJson(req);
  const { idToken, grade, section, title, html } = body;
  if (!idToken) { res.statusCode = 401; return res.end(JSON.stringify({ ok: false, error: 'مفيش جلسة' })); }
  if (!GRADES.includes(String(grade || ''))) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'صف غير معروف' })); }
  if (!SECTIONS.includes(String(section || ''))) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'قسم غير معروف' })); }
  const clean = sanitizeHtml(html);
  if (!clean.trim()) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'مفيش HTML صالح بعد التنقية' })); }
  if (clean.length > MAX_HTML) { res.statusCode = 413; return res.end(JSON.stringify({ ok: false, error: 'المحتوى كبير' })); }

  const who = await canWrite(idToken);
  if (!who.ok) { res.statusCode = who.status || 401; return res.end(JSON.stringify({ ok: false, error: who.error })); }
  if (!who.can) { res.statusCode = 403; return res.end(JSON.stringify({ ok: false, error: 'الحساب ده مش مسموح له يكتب في تعليم' })); }

  // Written with the caller's own token, so the Firestore rules are the second gate, not this file.
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/eduContent?key=${KEY}`;
  const payload = {
    fields: fields({
      grade: String(grade),
      section: String(section),
      title: String(title || '').slice(0, 200),
      html: clean,
      createdAt: new Date().toISOString(),
      createdBy: who.email || who.uid || '',
    }),
  };
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + idToken }, body: JSON.stringify(payload) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = (j && j.error && j.error.status) === 'PERMISSION_DENIED' ? 'القواعد رفضت الكتابة' : 'فشل الحفظ';
    res.statusCode = 502;
    return res.end(JSON.stringify({ ok: false, error: msg }));
  }
  // The site reads a build snapshot, not Firestore, so ask Vercel to rebuild it now. A failed call
  // never loses the save: the piece is already stored and appears with the next build.
  let refresh = 'none';
  const hook = process.env.SNAPSHOT_HOOK || '';
  if (hook) {
    try {
      const h = await fetch(hook, { method: 'POST' });
      refresh = h.ok ? 'queued' : 'failed';
    } catch (e) { refresh = 'failed'; }
  }
  res.statusCode = 200;
  return res.end(JSON.stringify({ ok: true, id: String(j.name || '').split('/').pop(), refresh: refresh }));
}

// One endpoint for every panel edit: exams, games, tools and the pasted pieces. The section's own
// perms row decides who may add / edit / delete, the Firestore rules check it again, and the site's
// snapshot is rebuilt afterwards.
const ALLOWED_COLS = ['exams', 'games', 'tools', 'eduContent', 'articles', 'courses'];
const SECTION_OF = { exams: 'exams', games: 'games', tools: 'tools', eduContent: 'exams', articles: 'articles', courses: 'courses' };
async function saveItem(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const body = await readJson(req);
  const idToken = body.idToken;
  const col = String(body.col || '');
  const action = String(body.action || 'add');
  const id = String(body.id || '');
  let data = body.data && typeof body.data === 'object' ? body.data : {};
  if (!idToken) { res.statusCode = 401; return res.end(JSON.stringify({ ok: false, error: 'مفيش جلسة' })); }
  if (ALLOWED_COLS.indexOf(col) < 0) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'قسم غير معروف' })); }
  if (['add', 'edit', 'delete'].indexOf(action) < 0) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'عملية غير معروفة' })); }
  if (action !== 'delete' && (!data || typeof data !== 'object')) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'مفيش بيانات' })); }
  if (action !== 'add' && !id) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'مفيش معرّف' })); }

  const who = await canWrite(idToken, SECTION_OF[col], action);
  if (!who.ok) { res.statusCode = who.status || 401; return res.end(JSON.stringify({ ok: false, error: who.error })); }
  if (!who.can) { res.statusCode = 403; return res.end(JSON.stringify({ ok: false, error: 'الحساب ده مش مسموح له هنا' })); }

  if (col === 'eduContent' && typeof data.html === 'string') {
    const clean = sanitizeHtml(data.html);
    if (!clean.trim()) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'مفيش HTML صالح بعد التنقية' })); }
    data = Object.assign({}, data, { html: clean });
  }
  data.updatedAt = new Date().toISOString();
  data.updatedBy = who.email || who.uid || '';

  const base = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/${col}`;
  const url = action === 'add' ? `${base}?key=${KEY}` : `${base}/${encodeURIComponent(id)}?key=${KEY}`;
  const opts = { headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + idToken } };
  if (action === 'delete') { opts.method = 'DELETE'; }
  else if (action === 'add') { opts.method = 'POST'; opts.body = JSON.stringify({ fields: fields(data) }); }
  else { opts.method = 'PATCH'; opts.body = JSON.stringify({ fields: fields(data) }); }

  const r = await fetch(url, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const denied = (j && j.error && j.error.status) === 'PERMISSION_DENIED';
    res.statusCode = 502;
    return res.end(JSON.stringify({ ok: false, error: denied ? 'القواعد رفضت العملية' : 'فشل الحفظ' }));
  }

  // Rebuild the site's snapshot so the change shows up on the site.
  let refresh = 'none';
  const hook = process.env.SNAPSHOT_HOOK || '';
  if (hook) {
    try { const h = await fetch(hook, { method: 'POST' }); refresh = h.ok ? 'queued' : 'failed'; }
    catch (e) { refresh = 'failed'; }
  }
  res.statusCode = 200;
  return res.end(JSON.stringify({ ok: true, id: action === 'add' ? String(j.name || '').split('/').pop() : id, refresh: refresh }));
}

// Bulk save: one commit for many documents (used to move the tools' code out of the repo).
// Same permission check, one snapshot refresh at the end instead of one per document.
async function saveBulk(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const body = await readJson(req);
  const idToken = body.idToken;
  const items = Array.isArray(body.items) ? body.items : [];
  if (!idToken) { res.statusCode = 401; return res.end(JSON.stringify({ ok: false, error: 'مفيش جلسة' })); }
  if (!items.length) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'مفيش عناصر' })); }
  if (items.length > 400) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'عدد كبير في مرة واحدة' })); }
  const who = await canWrite(idToken, 'tools', 'edit');
  if (!who.ok) { res.statusCode = who.status || 401; return res.end(JSON.stringify({ ok: false, error: who.error })); }
  if (!who.can) { res.statusCode = 403; return res.end(JSON.stringify({ ok: false, error: 'الحساب ده مش مسموح له' })); }

  const writes = [];
  for (const it of items) {
    const col = String(it.col || '');
    const id = String(it.id || '');
    if (ALLOWED_COLS.indexOf(col) < 0 || !id) continue;
    const data = Object.assign({}, it.data || {}, { updatedAt: new Date().toISOString(), updatedBy: who.email || who.uid || '' });
    writes.push({ update: { name: `projects/${PROJECT}/databases/(default)/documents/${col}/${id}`, fields: fields(data) } });
  }
  if (!writes.length) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'مفيش عناصر صالحة' })); }
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + idToken },
    body: JSON.stringify({ writes }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const denied = (j && j.error && j.error.status) === 'PERMISSION_DENIED';
    res.statusCode = 502;
    return res.end(JSON.stringify({ ok: false, error: denied ? 'القواعد رفضت العملية' : 'فشل الحفظ', detail: JSON.stringify(j).slice(0, 200) }));
  }
  let refresh = 'none';
  const hook = process.env.SNAPSHOT_HOOK || '';
  if (hook) { try { const h = await fetch(hook, { method: 'POST' }); refresh = h.ok ? 'queued' : 'failed'; } catch (e) { refresh = 'failed'; } }
  res.statusCode = 200;
  return res.end(JSON.stringify({ ok: true, saved: writes.length, refresh: refresh }));
}

module.exports = { save, saveItem, saveBulk, canWrite, readJson, SECTIONS };
