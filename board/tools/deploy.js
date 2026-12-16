/* نشر على Firebase Hosting بالـAPI مباشرة (بدون firebase-tools).
   الاستخدام:
     node tools/deploy.js --channel staging        # قناة معاينة (مش اللايف)
     node tools/deploy.js --live                   # اللايف — بموافقة إسلام بس
*/
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const { saToken, P } = require('./cardlib.js');
const SITE = P;               // الموقع الافتراضي للمشروع
const ROOT = path.join(__dirname, '..', 'site');

const HOSTCFG = {
  cleanUrls: true,
  trailingSlashBehavior: 'REMOVE',
  headers: [{ glob: '**', headers: { 'Cache-Control': 'no-store' } }],
  redirects: [
    { glob: '/v3', location: '/', statusCode: 301 },
    { glob: '/reports', location: '/', statusCode: 301 },
    { glob: '/report/**', location: '/', statusCode: 301 },
    { glob: '/report', location: '/', statusCode: 301 }
  ]
};

function walk(dir, base = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const rel = base ? base + '/' + e.name : e.name;
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), rel));
    else out.push(rel);
  }
  return out;
}
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

async function api(url, opts, token) {
  const r = await fetch(url, Object.assign({}, opts, {
    headers: Object.assign({ authorization: 'Bearer ' + token, 'content-type': 'application/json' }, (opts && opts.headers) || {})
  }));
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch (e) { }
  if (!r.ok) throw new Error(url + ' -> ' + r.status + ' ' + txt.slice(0, 500));
  return j;
}

(async () => {
  const wantLive = process.argv.includes('--live');
  const chIdx = process.argv.indexOf('--channel');
  const channel = wantLive ? 'live' : (chIdx > 0 ? process.argv[chIdx + 1] : 'staging');
  const t = await saToken(['https://www.googleapis.com/auth/cloud-platform', 'https://www.googleapis.com/auth/firebase']);
  const base = 'https://firebasehosting.googleapis.com/v1beta1/sites/' + SITE;

  const files = walk(ROOT);
  const contents = {}; const hashes = {};
  for (const f of files) {
    const buf = fs.readFileSync(path.join(ROOT, f));
    const gz0 = zlib.gzipSync(buf); contents[f] = gz0; hashes['/' + f] = sha(gz0);
  }
  const version = await api(base + '/versions', { method: 'POST', body: JSON.stringify({ config: HOSTCFG }) }, t);
  version.versionId = version.versionId || (version.name || '').split('/').pop();
  const pop = await api(base + '/versions/' + version.versionId + ':populateFiles',
    { method: 'POST', body: JSON.stringify({ files: hashes }) }, t);
  const need = new Set(pop.uploadRequiredHashes || []);
  const uploadUrl = pop.uploadUrl;
  let up = 0;
  for (const f of files) {
    if (!need.has(hashes['/' + f])) continue;
    const gz = contents[f];
    const r = await fetch(uploadUrl + '/' + hashes['/' + f], {
      method: 'POST',
      headers: { authorization: 'Bearer ' + t, 'content-type': 'application/octet-stream' },
      body: gz
    });
    if (!r.ok) throw new Error('upload ' + f + ' ' + r.status + ' ' + (await r.text()).slice(0, 300));
    up++;
  }
  await api(base + '/versions/' + version.versionId,
    { method: 'PATCH', body: JSON.stringify({ status: 'FINALIZED' }) }, t);
  let vstat = 'CREATED';
  for (let i = 0; i < 20 && vstat !== 'FINALIZED'; i++) {
    await new Promise(r => setTimeout(r, 1500));
    const vv = await api(base + '/versions/' + version.versionId, {}, t);
    vstat = vv.status;
  }
  console.log('version', version.versionId, '| files', files.length, '| uploaded', up, '| status', vstat);
  if (vstat !== 'FINALIZED') throw new Error('version not finalized: ' + vstat);

  if (!wantLive) {
    let ch;
    try { ch = await api(base + '/channels/' + channel, {}, t); }
    catch (e) { ch = await api(base + '/channels?channelId=' + channel, { method: 'POST', body: '{}' }, t); }
    const rel = await api(base + '/channels/' + channel + '/releases?versionName=' + encodeURIComponent('sites/' + SITE + '/versions/' + version.versionId),
      { method: 'POST', body: JSON.stringify({ message: 'staging' }) }, t);
    console.log('channel', channel, '->', rel.release?.version?.name || version.versionId);
    console.log('URL https://' + SITE + '--' + channel + '-*.web.app  (انظر قناة ' + channel + ')');
    const ch2 = await api(base + '/channels/' + channel, {}, t);
    console.log('channelUrl', ch2.url || ch2.channel?.url || '');
  } else {
    const rel = await api(base + '/channels/live/releases?versionName=' + encodeURIComponent('sites/' + SITE + '/versions/' + version.versionId),
      { method: 'POST', body: JSON.stringify({ message: 'live' }) }, t);
    console.log('LIVE release', rel.release?.version?.name, rel.release?.releaseTime);
  }
})().catch(e => { console.error('DEPLOY FAILED', e.message); process.exit(1); });
