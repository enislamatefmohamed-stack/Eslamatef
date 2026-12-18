// api/whoami.js  —  answers exactly one question for the site UI: is the signed-in user an admin?
// The response is { admin: true|false } and nothing else: no email, no uid, no role, no list.
// The admin allow-list and the role lookup stay on the server, so nothing about who is an
// admin ships to the browser of a visitor who is not one.
const { PROJECT, KEY } = require('./_lib/site');

const AUTH = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${KEY}`;
const ADMIN_ROLES = ['admin', 'مدير'];
// Same allow-list as the admin panel; ADMIN_EMAILS can extend it from the environment.
const DEFAULT_ALLOW = ['en.islam.atef.mohamed@gmail.com', 'islam.atef.sec@gmail.com', 'islamatef01016834012@gmail.com'];

async function readJson(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (e) { return {}; }
}

async function roleOf(uid, token) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/users/${uid}?key=${KEY}`;
  let r = await fetch(url, token ? { headers: { Authorization: 'Bearer ' + token } } : {});
  if (!r.ok && token) r = await fetch(url);
  if (!r.ok) return '';
  const j = await r.json();
  return String((j.fields && j.fields.role && j.fields.role.stringValue) || '').trim();
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.statusCode = 405; return res.end(JSON.stringify({ admin: false })); }
  const { idToken } = await readJson(req);
  if (!idToken) { res.statusCode = 401; return res.end(JSON.stringify({ admin: false })); }
  let u = null;
  try {
    const r = await fetch(AUTH, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
    const j = await r.json();
    u = (j && j.users && j.users[0]) || null;
  } catch (e) { u = null; }
  if (!u) { res.statusCode = 401; return res.end(JSON.stringify({ admin: false })); }
  const allow = DEFAULT_ALLOW.concat((process.env.ADMIN_EMAILS || '').split(',')).map((x) => x.trim().toLowerCase()).filter(Boolean);
  const byEmail = !!u.email && allow.includes(String(u.email).toLowerCase());
  const role = byEmail ? '' : await roleOf(u.localId, idToken).catch(() => '');
  const admin = byEmail || ADMIN_ROLES.includes(role);
  // edu: may this visitor paste content into the «تعليم» sections? Admins always may; anyone else
  // needs users/{uid}.perms.exams.add (or edit). The same answer gates the save endpoint.
  let edu = admin;
  if (!edu) { try { const w = await require('./_lib/edu').canWrite(idToken); edu = !!(w && w.can); } catch (e) { edu = false; } }
  res.statusCode = 200;
  return res.end(JSON.stringify({ admin: admin, edu: edu }));
};
