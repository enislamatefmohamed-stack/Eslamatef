/* مكتبة الكتابة على اللوحة الجديدة.
   - كل وكيل ليه هوية (uid = agent-<id>) بكلام custom claim agent:true — مفيش باسوردات ولا إيميلات.
   - الأدمن بيكتب بالـservice account (بيتخطى القواعد، للترحيل بس).
   - updatedAt و at بيتكتبوا serverTimestamp عشان القواعد تتحقق updatedAt == request.time. */
const crypto = require('crypto'), fs = require('fs');
const P = 'ghorfet-el-edara';
const API_KEY = 'AIzaSyAhwX_OkrWigELWZHOhxujioYsKiegaH2o';
const SA_PATH = process.env.SA_KEY || '/home/sandbox/.vault/ghorfet-el-edara-deploy-service-account-fcb4d6/password';
const b64u = b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const EMAIL = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;

function mask(s) {
  return typeof s === 'string' ? s.replace(EMAIL, m => {
    const p = m.split('@');
    return (p[0].length <= 3 ? p[0].slice(0, 1) + '…' : p[0].slice(0, 3) + '…') + '@' + p[1];
  }) : s;
}
function maskDeep(v) {
  if (Array.isArray(v)) return v.map(maskDeep);
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = maskDeep(v[k]); return o; }
  return mask(v);
}
function saJson() { return JSON.parse(fs.readFileSync(SA_PATH, 'utf8')); }

async function saToken(scopes) {
  const sa = saJson(), now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const c = b64u(JSON.stringify({
    iss: sa.client_email,
    scope: (scopes || ['https://www.googleapis.com/auth/datastore']).join(' '),
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600
  }));
  const s = crypto.createSign('RSA-SHA256'); s.update(h + '.' + c);
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: h + '.' + c + '.' + b64u(s.sign(sa.private_key)) })
  });
  const j = await r.json(); if (!j.access_token) throw new Error('sa token: ' + JSON.stringify(j));
  return j.access_token;
}

async function agentToken(agentId, extraClaims) {
  const sa = saJson(), now = Math.floor(Date.now() / 1000);
  const h = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const c = b64u(JSON.stringify({
    iss: sa.client_email, sub: sa.client_email,
    aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
    iat: now, exp: now + 3600, uid: agentId, claims: Object.assign({ agent: true }, extraClaims || {})
  }));
  const s = crypto.createSign('RSA-SHA256'); s.update(h + '.' + c);
  const custom = h + '.' + c + '.' + b64u(s.sign(sa.private_key));
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=' + API_KEY, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: custom, returnSecureToken: true })
  });
  const j = await r.json(); if (!j.idToken) throw new Error('signIn: ' + JSON.stringify(j));
  return j.idToken;
}

const enc = v => {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  if (v && typeof v === 'object') { const f = {}; for (const k in v) f[k] = enc(v[k]); return { mapValue: { fields: f } }; }
  return { nullValue: null };
};
const dec = v => {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec);
  if ('mapValue' in v) { const o = {}; for (const k in (v.mapValue.fields || {})) o[k] = dec(v.mapValue.fields[k]); return o; }
  return null;
};

const DOCS = 'https://firestore.googleapis.com/v1/projects/' + P + '/databases/(default)/documents/';
const COL = 'boardCards';

/* كتابة كارت + سطر سجل، بـcommit عشان serverTimestamp */
async function writeCard(agentId, card, note, opts) {
  opts = opts || {};
  const token = opts.token || await agentToken('agent-' + agentId);
  const docPath = 'projects/' + P + '/databases/(default)/documents/' + COL + '/' + agentId;
  const safe = maskDeep(card);
  const fields = enc(safe);
  const fieldPaths = Object.keys(fields);
  const writes = [{
    update: { name: docPath, fields },
    updateMask: { fieldPaths },
    updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }]
  }];
  if (note) {
    const logId = String(Date.now()) + Math.random().toString(36).slice(2, 6);
    writes.push({
      update: {
        name: docPath + '/log/' + logId,
        fields: enc({ note: mask(note), by: 'agent-' + agentId })
      },
      updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }]
    });
  }
  const r = await fetch('https://firestore.googleapis.com/v1/projects/' + P + '/databases/(default)/documents:commit', {
    method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify({ writes })
  });
  const txt = await r.text();
  if (!r.ok) throw new Error('commit ' + r.status + ': ' + txt.slice(0, 600));
  return JSON.parse(txt);
}

async function getDoc(path, token) {
  const t = token || await saToken();
  const r = await fetch(DOCS + path, { headers: { authorization: 'Bearer ' + t } });
  if (!r.ok) return null;
  const j = await r.json();
  const o = {}; for (const k in (j.fields || {})) o[k] = dec(j.fields[k]);
  return o;
}

async function listCol(path, token) {
  const t = token || await saToken();
  const r = await fetch(DOCS + path + '?pageSize=200', { headers: { authorization: 'Bearer ' + t } });
  const j = await r.json();
  return (j.documents || []).map(d => {
    const o = { id: d.name.split('/').pop() }; for (const k in (d.fields || {})) o[k] = dec(d.fields[k]);
    return o;
  });
}

module.exports = { P, API_KEY, SA_PATH, COL, saToken, agentToken, writeCard, getDoc, listCol, enc, dec, mask, maskDeep, DOCS };
