// api/track.js  -  counts one page view into visits/{YYYY-MM-DD} (Africa/Cairo day).
// A visit is one page load of a public page: a signed-in member's page load counts as a member
// visit, anyone else counts as a guest visit. Nothing is stored about the visitor except that
// count, and the write is an atomic increment so concurrent visits never lose a number.
const { PROJECT, KEY } = require('./_lib/site');
const AUTH = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${KEY}`;
// Admin and staff visits are not traffic: the same allow-list the panel uses, plus role=admin.
const ADMIN_EMAILS = ['en.islam.atef.mohamed@gmail.com', 'islam.atef.sec@gmail.com', 'islamatef01016834012@gmail.com'];
const ADMIN_ROLES = ['admin', 'مدير'];

function readJson(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { resolve({}); } });
    req.on('error', () => resolve({}));
  });
}
function cairoDay() {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date()); }
  catch (e) { return new Date().toISOString().slice(0, 10); }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.statusCode = 204; return res.end(); }
  const body = await readJson(req);
  let member = false;
  if (body.idToken) {
    try {
      const r = await fetch(AUTH, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: body.idToken }) });
      const j = await r.json();
      const u = j && j.users && j.users[0];
      member = !!u;
      if (u) {
        const email = String(u.email || '').toLowerCase();
        if (ADMIN_EMAILS.includes(email)) { res.statusCode = 204; return res.end(); }
        try {
          const doc = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/users/${u.localId}?key=${KEY}`, { headers: { Authorization: 'Bearer ' + body.idToken } });
          if (doc.ok) {
            const d = await doc.json();
            const role = String((d.fields && d.fields.role && d.fields.role.stringValue) || '').trim();
            if (ADMIN_ROLES.includes(role)) { res.statusCode = 204; return res.end(); }
          }
        } catch (e) { /* if the role lookup fails we still count the visit as a member */ }
      }
    } catch (e) { member = false; }
  }
  // Vercel fills x-vercel-ip-country on every request, free: the ISO country of the visitor.
  const cc = String(req.headers['x-vercel-ip-country'] || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
  const doc = `projects/${PROJECT}/databases/(default)/documents/visits/${cairoDay()}`;
  const fieldTransforms = [
    { fieldPath: 'total', increment: { integerValue: '1' } },
    { fieldPath: member ? 'members' : 'guests', increment: { integerValue: '1' } },
  ];
  if (cc) fieldTransforms.push({ fieldPath: `countries.${cc}`, increment: { integerValue: '1' } });

  // Device, OS and browser come from the User-Agent of the same request: no extra script, no cookie.
  const ua = String(req.headers['user-agent'] || '');
  const device = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua) ? 'tablet'
    : /Mobi|iPhone|iPod|Android|Windows Phone/i.test(ua) ? 'phone' : 'desktop';
  const os = /iPhone|iPad|iPod/i.test(ua) ? 'ios'
    : /Android/i.test(ua) ? 'android'
    : /Windows/i.test(ua) ? 'windows'
    : /Macintosh|Mac OS X/i.test(ua) ? 'macos'
    : /Linux|X11/i.test(ua) ? 'linux' : 'other';
  const browser = /Edg\//i.test(ua) ? 'edge'
    : /OPR\/|Opera/i.test(ua) ? 'opera'
    : /Firefox\//i.test(ua) ? 'firefox'
    : /Chrome\//i.test(ua) && !/Chromium/i.test(ua) ? 'chrome'
    : /Safari\//i.test(ua) ? 'safari' : 'other';
  fieldTransforms.push({ fieldPath: `devices.${device}`, increment: { integerValue: '1' } });
  fieldTransforms.push({ fieldPath: `os.${os}`, increment: { integerValue: '1' } });
  fieldTransforms.push({ fieldPath: `browsers.${browser}`, increment: { integerValue: '1' } });
  try {
    await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:commit?key=${KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: [{ transform: { document: doc, fieldTransforms } }] }),
    });
  } catch (e) { /* a lost count must never break the page */ }
  res.statusCode = 204;
  return res.end();
};
