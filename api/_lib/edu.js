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

async function userDoc(uid, idToken) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/users/${uid}?key=${KEY}`;
  let r = await fetch(url, { headers: { Authorization: 'Bearer ' + idToken } });
  if (!r.ok) r = await fetch(url);
  if (!r.ok) return null;
  const j = await r.json();
  const f = j.fields || {};
  const perms = (f.perms && f.perms.mapValue && f.perms.mapValue.fields) || {};
  const edu = (perms.exams && perms.exams.mapValue && perms.exams.mapValue.fields) || {};
  const on = (k) => !!(edu[k] && edu[k].booleanValue === true);
  return {
    role: String((f.role && f.role.stringValue) || '').trim(),
    canAdd: on('add') || on('edit'),
  };
}

// {ok:true, can:true|false} for the button, and the same answer gates the save below.
async function canWrite(idToken) {
  const u = await userOf(idToken);
  if (!u) return { ok: false, status: 401, error: 'جلسة غير صالحة' };
  const allow = DEFAULT_ALLOW.concat((process.env.ADMIN_EMAILS || '').split(',')).map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (u.email && allow.includes(String(u.email).toLowerCase())) return { ok: true, can: true, uid: u.localId, email: u.email };
  const doc = await userDoc(u.localId, idToken).catch(() => null);
  const admin = !!doc && ADMIN_ROLES.includes(doc.role);
  return { ok: true, can: admin || (!!doc && doc.canAdd), uid: u.localId, email: u.email || '' };
}

function fields(o) {
  const f = {};
  for (const k in o) {
    const v = o[k];
    if (typeof v === 'number') f[k] = { integerValue: String(v) };
    else f[k] = { stringValue: String(v == null ? '' : v) };
  }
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

module.exports = { save, canWrite, readJson, SECTIONS };
