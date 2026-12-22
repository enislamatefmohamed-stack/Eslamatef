// api/_lib/ga.js  -  reads the GA4 property of this site through the Analytics Data API.
// Credentials: GA_SA_JSON on Vercel (the deploy service account's key, base64 or raw JSON),
// with that service account added as a Viewer on the GA property. No data is cached to disk.
const crypto = require('crypto');

const PROPERTY = process.env.GA_PROPERTY_ID || '557165130';
let cache = { at: 0, key: '', data: null };

function creds() {
  const raw = (process.env.GA_SA_JSON || '').trim();
  if (!raw) return null;
  try {
    const json = raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
    const sa = JSON.parse(json);
    if (!sa.client_email || !sa.private_key) return null;
    return sa;
  } catch (e) { return null; }
}
const configured = () => !!creds();

function b64(o) { return Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url'); }

async function token(sa) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'RS256', typ: 'JWT' });
  const body = b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/analytics.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const sig = crypto.createSign('RSA-SHA256').update(head + '.' + body).sign(sa.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${body}.${sig}` }),
  });
  const j = await r.json();
  return j.access_token || '';
}

async function report(range) {
  const sa = creds();
  if (!sa) return { ok: false, error: 'not-configured' };
  const key = range;
  if (cache.data && cache.key === key && Date.now() - cache.at < 5 * 60 * 1000) return cache.data;
  try {
    const at = await token(sa);
    if (!at) return { ok: false, error: 'token' };
    const base = `https://analyticsdata.googleapis.com/v1beta/properties/${PROPERTY}:runReport`;
    const call = async (payload) => {
      const r = await fetch(base, { method: 'POST', headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!r.ok) throw new Error('ga ' + r.status);
      return r.json();
    };
    const dr = [{ startDate: range, endDate: 'today' }];
    const [totals, byDay, byCountry, byDevice, members] = await Promise.all([
      call({ dateRanges: dr, metrics: [{ name: 'sessions' }, { name: 'totalUsers' }, { name: 'screenPageViews' }] }),
      call({ dateRanges: dr, dimensions: [{ name: 'date' }], metrics: [{ name: 'sessions' }], orderBys: [{ dimension: { dimensionName: 'date' } }] }),
      call({ dateRanges: dr, dimensions: [{ name: 'country' }], metrics: [{ name: 'sessions' }], orderBys: [{ metric: { metricName: 'sessions' }, desc: true }], limit: 6 }),
      call({ dateRanges: dr, dimensions: [{ name: 'deviceCategory' }], metrics: [{ name: 'sessions' }] }),
      // Members = distinct users who fired the site's member_visit event (auth.js, once per session).
      call({
        dateRanges: dr,
        metrics: [{ name: 'totalUsers' }, { name: 'sessions' }],
        dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { matchType: 'EXACT', value: 'member_visit' } } },
      }),
    ]);
    const rowsOf = (rep, dim) => (rep.rows || []).map((r) => ({ label: dim ? r.dimensionValues[0].value : '', value: Number(r.metricValues[0].value) || 0 }));
    const out = {
      ok: true,
      totals: (totals.rows && totals.rows[0] && totals.rows[0].metricValues || []).map((m) => Number(m.value) || 0),
      days: rowsOf(byDay, true),
      countries: rowsOf(byCountry, true),
      devices: rowsOf(byDevice, true),
      members: ((members.rows && members.rows[0] && members.rows[0].metricValues) || []).map((m) => Number(m.value) || 0),
    };
    cache = { at: Date.now(), key, data: out };
    return out;
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  }
}

module.exports = { report, configured, PROPERTY };
