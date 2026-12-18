// api/track.js  -  counts one page view into visits/{YYYY-MM-DD} (Africa/Cairo day).
// A visit is one page load of a public page: a signed-in member's page load counts as a member
// visit, anyone else counts as a guest visit. Nothing is stored about the visitor except that
// count, and the write is an atomic increment so concurrent visits never lose a number.
const { PROJECT, KEY } = require('./_lib/site');
const AUTH = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${KEY}`;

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
      member = !!(j && j.users && j.users[0]);
    } catch (e) { member = false; }
  }
  const doc = `projects/${PROJECT}/databases/(default)/documents/visits/${cairoDay()}`;
  const fieldTransforms = [
    { fieldPath: 'total', increment: { integerValue: '1' } },
    { fieldPath: member ? 'members' : 'guests', increment: { integerValue: '1' } },
  ];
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
