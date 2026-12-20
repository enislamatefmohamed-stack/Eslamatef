// api/admin.js  -  Phase 1 of the static admin panel: Google sign-in (Firebase Auth)
// and a read-only view of the same data the Flutter dashboard shows.
// Nothing here writes to Firestore. The Flutter panel stays untouched at /admin-flutter.
const crypto = require('crypto');
const { esc, page, send, CACHE, PROJECT, KEY, list } = require('./_lib/site');

const AUTH = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${KEY}`;
const COOKIE = 'adm';
// No fallback: without a real secret the panel refuses every sign-in and every session.
const SECRET = process.env.ADMIN_COOKIE_SECRET || '';
const SESSION_TTL = 60 * 60 * 12; // 12 hours
const enabled = () => SECRET.length >= 32;
const sign = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
function setCookie(res, uid, email, token) {
  const ts = Math.floor(Date.now() / 1000);
  const body = `${uid}.${Buffer.from(email || '').toString('base64url')}.${ts}`;
  const v = `${body}.${sign(body)}`;
  res.setHeader('Set-Cookie', [
    `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_TTL}`,
    `admt=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
  ]);
}
function clearCookie(res) {
  res.setHeader('Set-Cookie', [
    `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
    `admt=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
  ]);
}
function cookie(req, name) {
  const raw = (req.headers.cookie || '').split(';').map((x) => x.trim()).find((x) => x.startsWith(name + '='));
  return raw ? raw.slice(name.length + 1) : '';
}
function session(req) {
  if (!enabled()) return null;
  const v = cookie(req, COOKIE);
  if (!v) return null;
  const i = v.lastIndexOf('.');
  const body = v.slice(0, i), sig = v.slice(i + 1);
  if (!body || sign(body) !== sig) return null;
  const [uid, em, ts] = body.split('.');
  if (Math.floor(Date.now() / 1000) - Number(ts) > SESSION_TTL) return null;
  return { uid, email: Buffer.from(em, 'base64url').toString() };
}

// The account must be a signed-in Google user whose Firestore role is admin / مدير.
const ADMIN_ROLES = ['admin', 'مدير'];
// His own Google accounts, used when the Firestore `users` doc cannot be read (the live rules deny it).
const DEFAULT_ALLOW = ['en.islam.atef.mohamed@gmail.com', 'islam.atef.sec@gmail.com', 'islamatef01016834012@gmail.com'];
async function roleOf(uid, token) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/users/${uid}?key=${KEY}`;
  let r = await fetch(url, token ? { headers: { Authorization: 'Bearer ' + token } } : {});
  if (!r.ok && token) r = await fetch(url);
  if (!r.ok) return null;
  const j = await r.json();
  const f = (j.fields && j.fields.role && j.fields.role.stringValue) || '';
  return f.trim();
}

const CSS2 = `
.aw{max-width:1000px;margin:0 auto;padding:18px 14px 40px}
.ac{background:var(--card);border:1px solid var(--bd);border-radius:18px;padding:18px 16px;margin-top:14px;overflow-x:auto}
.ac h2{font-size:17px;font-weight:900;margin:0 0 10px}
.stats{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:14px}
@media(min-width:700px){.stats{grid-template-columns:repeat(4,1fr)}}
.stt{background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:14px;text-align:center}
.stt b{display:block;font-size:22px;font-weight:900;line-height:1.3}
.stt span{display:block;font-size:12px;color:var(--mut);font-weight:700}
.tb{width:100%;border-collapse:collapse;font-size:13.5px;min-width:520px}
.tb th,.tb td{padding:9px 8px;border-bottom:1px solid var(--bd);text-align:right;vertical-align:top}
.tb th{font-size:12px;color:var(--mut);font-weight:800}
.tb td.t{font-weight:700}
.bdg{display:inline-block;border-radius:99px;padding:2px 10px;font-size:11.5px;font-weight:800;white-space:nowrap}
.bdg.g{background:rgba(16,185,129,.14);color:#059669}
.bdg.o{background:rgba(245,158,11,.16);color:#B45309}
.bdg.b{background:rgba(2,132,199,.14);color:#0284C7}
.sg{max-width:420px;margin:40px auto;padding:0 16px;text-align:center}
.sg .bx{background:var(--card);border:1px solid var(--bd);border-radius:22px;padding:26px 18px}
.sg h1{font-size:20px;font-weight:900;margin:12px 0 6px}
.sg p{color:var(--mut);font-size:13.5px;margin:0 0 18px}
.gbtn{display:inline-flex;align-items:center;gap:10px;background:#fff;color:#1F2937;border:1px solid #DADCE0;border-radius:12px;padding:11px 18px;font-weight:800;font-size:14px}
.err{color:#DC2626;font-size:13px;font-weight:700;margin-top:12px;min-height:18px}
.who{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--mut);font-weight:700;flex-wrap:wrap}
.who form{margin:0}
.who button{border:1px solid var(--bd);background:transparent;color:var(--ink);border-radius:10px;padding:6px 12px;font-weight:800;font-size:12.5px}
`;

// page() puts everything passed as extraJs inside one <script> tag, so the SDK files load from
// the body and only the inline code goes to extraJs.
const SDK = `<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-storage-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"></script>`;

const FIREBASE = `
var cfg={apiKey:${JSON.stringify(KEY)},authDomain:${JSON.stringify(PROJECT + '.firebaseapp.com')},projectId:${JSON.stringify(PROJECT)}};
firebase.initializeApp(cfg);
var auth=firebase.auth();
function el(id){return document.getElementById(id);}
function show(m){var e=el('err'); if(e){e.textContent=m||'';}}
function view(which){
  el('boot').style.display = which==='boot' ? 'block' : 'none';
  el('signin').style.display = which==='signin' ? 'block' : 'none';
  el('notadmin').style.display = which==='notadmin' ? 'block' : 'none';
}
function busy(on){
  var g=el('g'); if(g){g.disabled=!!on; g.style.opacity=on?'.6':'1';}
}
function code(e){return (e&&e.code)?String(e.code):((e&&e.message)?String(e.message):'unknown');}
function signIn(idToken){
  return fetch('/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:idToken})})
    .then(function(r){ return r.json().then(function(j){ return {status:r.status,body:j}; }); });
}
function gGo(){
  show(''); busy(true);
  var settled=false;
  var guard=setTimeout(function(){ if(settled) return; settled=true; busy(false); show('النافذة مفتحتش أو اتقفلت. جرّب تاني.'); },9000);
  auth.signInWithPopup(new firebase.auth.GoogleAuthProvider())
    .then(function(r){ settled=true; clearTimeout(guard); return r.user.getIdToken(); })
    .then(function(t){ return signIn(t); })
    .then(function(x){
      if(x.body&&x.body.ok){ location.reload(); return; }
      busy(false);
      if(x.status===403){ show('الحساب ده مش إدارة.'); } else { show((x.body&&x.body.error)||'تعذر الدخول'); }
    })
    .catch(function(e){
      settled=true; clearTimeout(guard); busy(false);
      var c=code(e);
      if(c==='auth/unauthorized-domain'){ show('النطاق ده مش مصرح له في إعدادات Firebase. راسل الإدارة.'); }
      else if(c==='auth/popup-blocked'||c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request'){ show('المتصفح منع نافذة جوجل أو إنك قفلتها. جرّب تاني.'); }
      else { show('تعذر الدخول بجوجل: '+c); }
    });
}
function autoOpen(u){
  view('boot'); el('boot').textContent='بنتأكد من صلاحيتك…';
  return u.getIdToken().then(function(t){
    return fetch('/api/whoami',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:t})})
      .then(function(r){ return r.json(); })
      .then(function(j){
        if(!j || j.admin !== true){ view('notadmin'); el('who').textContent=u.email||''; return; }
        el('boot').textContent='بنفتح اللوحة…';
        return signIn(t).then(function(x){
          if(x.body&&x.body.ok){ location.reload(); return; }
          view('signin'); show((x.body&&x.body.error)||'تعذر فتح اللوحة');
        });
      });
  }).catch(function(){ view('signin'); });
}
document.addEventListener('click',function(e){
  if(!e.target.closest) return;
  if(e.target.closest('#g')) gGo();
  else if(e.target.closest('#out')){ auth.signOut().then(function(){ location.reload(); }); }
});
auth.onAuthStateChanged(function(u){
  if(!u){ view('signin'); return; }
  autoOpen(u);
});
`;

function signInPage(host, error) {
  const body = `<div class="sg"><div class="bx">
  <svg width="46" height="46" viewBox="0 0 24 24" fill="currentColor" style="margin:0 auto;color:#0284C7"><path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1zm-3 0h-4V7a2 2 0 0 1 4 0v2z"/></svg>
  <h1>لوحة التحكم</h1>
  <p>سجّل الدخول بحساب جوجل الخاص بالإدارة.</p>
  <div id="boot">بنشوف حالة الدخول…</div>
  <div id="signin" style="display:none">
  <button class="gbtn" id="g" type="button">
    <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.2 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-2.8-.4-4.1H24v7.8h12.5c-.3 2.1-1.6 5.2-4.6 7.3l7.6 5.9c4.4-4.1 6.6-10.1 6.6-16.9z"/><path fill="#FBBC05" d="M10.4 28.7A14.6 14.6 0 0 1 9.6 24c0-1.6.3-3.2.8-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 12-2.1 16-5.9l-7.6-5.9c-2.1 1.4-4.8 2.4-8.4 2.4-6.3 0-11.7-3.7-13.6-9.8l-7.8 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
    الدخول بحساب جوجل
  </button>
  </div>
  <div id="notadmin" style="display:none">
    <p style="font-weight:800;color:#DC2626;margin:6px 0 2px">الحساب ده مش إدارة</p>
    <p style="font-size:12px;color:#64748B;direction:ltr" id="who"></p>
    <button class="gbtn" id="out" type="button" style="background:#fff;color:#334155;border:1.5px solid #E2E8F0;justify-content:center">تسجيل خروج</button>
  </div>
  <div class="err" id="err">${esc(error || '')}</div>
  </div></div></div>`;
  return adminDoc({
    title: 'لوحة التحكم',
    email: '',
    css: `${CSS2}<style>.sg{min-height:calc(100vh - 64px);display:grid;place-items:center;padding:24px 14px}.bx{max-width:420px;width:100%;text-align:center;background:#fff;border:1px solid #EDF1F6;border-radius:24px;padding:30px 22px;box-shadow:0 18px 40px rgba(15,23,42,.08)}.bx h1{font-size:22px;font-weight:900;margin:14px 0 6px}.bx p{color:#64748B;font-size:13px;margin:0 0 16px}.gbtn{display:flex;align-items:center;justify-content:center;gap:9px;width:100%;border:1px solid #E2E8F0;background:#fff;color:#0F172A;border-radius:14px;padding:13px;font:inherit;font-weight:900;font-size:14px;cursor:pointer}.err{color:#DC2626;font-size:13px;font-weight:800;margin-top:12px;min-height:18px}</style>`,
    body: body,
    scripts: `<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
<script>${FIREBASE}</script>`,
  });
}

const fmt = (v) => {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d)) return '';
  return d.toISOString().slice(0, 10);
};

// Reads with the signed-in user's own token first: the live rules deny anonymous reads on `users`.
async function listAs(col, fields, token) {
  const mask = (fields || []).map((f) => `&mask.fieldPaths=${encodeURIComponent(f)}`).join('');
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/${col}?pageSize=300&key=${KEY}${mask}`;
  const r = await fetch(url, token ? { headers: { Authorization: 'Bearer ' + token } } : {});
  if (!r.ok) throw new Error(col + ' ' + r.status);
  const j = await r.json();
  return (j.documents || []).map((d) => {
    const o = {};
    for (const k in (d.fields || {})) {
      const f = d.fields[k];
      o[k] = f.stringValue !== undefined ? f.stringValue : f.booleanValue !== undefined ? f.booleanValue
        : f.integerValue !== undefined ? Number(f.integerValue) : f.arrayValue ? (f.arrayValue.values || []).length
        : f.timestampValue || f.doubleValue;
    }
    o._id = d.name.split('/').pop();
    return o;
  });
}

// اللوحة القديمة (ghorfet-el-edara) اتمسحت — كل قراءات اللوحة بقت على مشروع الموقع.
const BOARD = { project: PROJECT, key: KEY };
function valOf(f) {
  if (!f) return '';
  if (f.stringValue !== undefined) return f.stringValue;
  if (f.booleanValue !== undefined) return f.booleanValue;
  if (f.integerValue !== undefined) return Number(f.integerValue);
  if (f.timestampValue !== undefined) return f.timestampValue;
  if (f.arrayValue) return (f.arrayValue.values || []).map(valOf);
  if (f.mapValue) { const o = {}; const m = f.mapValue.fields || {}; for (const k in m) o[k] = valOf(m[k]); return o; }
  return '';
}
async function boardList(col, fields) {
  const mask = (fields || []).map((f) => `&mask.fieldPaths=${encodeURIComponent(f)}`).join('');
  const url = `https://firestore.googleapis.com/v1/projects/${BOARD.project}/databases/(default)/documents/${col}?pageSize=300&key=${BOARD.key}${mask}`;
  try {
    const r = await fetch(url);
    if (!r.ok) return [];
    const j = await r.json();
    return (j.documents || []).map((d) => {
      const o = {}; const F = d.fields || {};
      for (const k in F) o[k] = valOf(F[k]);
      o._id = d.name.split('/').pop();
      return o;
    });
  } catch (e) { return []; }
}
const FSTORE = require('./_lib/fstore');
function filePlay() {
  try {
    const fs = require('fs'), pathMod = require('path');
    const src = fs.readFileSync(pathMod.join(process.cwd(), 'server', 'play.js'), 'utf8');
    const m = src.match(/const DATA = (\{[\s\S]*?\});\nconst CATS/);
    return m ? JSON.parse(m[1]) : { games: [], tools: [] };
  } catch (e) { return { games: [], tools: [] }; }
}
function fileEdu() {
  try {
    const fs = require('fs'), pathMod = require('path');
    const ex = JSON.parse(fs.readFileSync(pathMod.join(process.cwd(), 'server', 'data', 'exams.json'), 'utf8'));
    return { exams: ex.exams || [] };
  } catch (e) { return { exams: [] }; }
}

// The dashboard counts what the site actually serves: Firestore first, the built-in files second.
async function playData() {
  const [g, t] = await Promise.all([FSTORE.list('games'), FSTORE.list('tools')]);
  if (g.length || t.length) {
    return {
      games: g.sort((a, b) => (a.order || 0) - (b.order || 0)),
      tools: t.sort((a, b) => (a.order || 0) - (b.order || 0)),
    };
  }
  return filePlay();
}
async function eduData() {
  const docs = await FSTORE.list('exams');
  const parsed = [];
  for (const d of docs.sort((a, b) => (a.order || 0) - (b.order || 0))) {
    try { parsed.push(d.json ? JSON.parse(d.json) : d); } catch (e) { /* skip a broken doc */ }
  }
  return parsed.length ? { exams: parsed } : fileEdu();
}

// Copies the built-in games, tools and exams into Firestore (idempotent, admin only).
async function seedContent(req, res) {
  const body = await readJson(req);
  const idToken = body.idToken;
  if (!idToken) return json(res, 400, { ok: false, error: 'missing token' });
  let u = null;
  try {
    const r = await fetch(AUTH, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
    const j = await r.json();
    u = (j && j.users && j.users[0]) || null;
  } catch (e) { u = null; }
  if (!u) return json(res, 401, { ok: false, error: 'جلسة غير صالحة' });
  const allow = DEFAULT_ALLOW.concat((process.env.ADMIN_EMAILS || '').split(',')).map((x) => x.trim().toLowerCase()).filter(Boolean);
  const byEmail = !!u.email && allow.includes(String(u.email).toLowerCase());
  const role = byEmail ? 'admin' : await roleOf(u.localId, idToken).catch(() => '');
  if (!byEmail && !ADMIN_ROLES.includes(String(role || '').trim())) return json(res, 403, { ok: false, error: 'الحساب ده مش إدارة' });

  const play = filePlay();
  const edu = fileEdu();
  const items = [];
  (play.games || []).forEach((g, i) => items.push({ col: 'games', id: g.id, data: { id: g.id, name: g.name || '', sub: g.sub || '', cat: g.cat || '', url: g.url || '', isNew: g.isNew === true, order: i } }));
  (play.tools || []).forEach((t, i) => items.push({ col: 'tools', id: t.id, data: { id: t.id, title: t.title || '', desc: t.desc || '', cat: t.cat || '', color: t.color || '', file: t.file || '', order: i } }));
  (edu.exams || []).forEach((e, i) => items.push({
    col: 'exams',
    id: `${e.grade}-${e.subject}-t${e.term || 1}`,
    data: { grade: e.grade, subject: e.subject, term: e.term || 1, file: e.file || '', questions: e.questions || 0, minutes: e.minutes || 0, order: i, json: JSON.stringify(e) },
  }));
  const out = { ok: true, games: 0, tools: 0, exams: 0 };
  for (let i = 0; i < items.length; i += 400) {
    const chunk = items.slice(i, i + 400);
    const w = await FSTORE.writeAll(chunk, idToken);
    if (!w.ok) return json(res, w.status, { ok: false, error: 'فايربيز رفض الكتابة (' + w.status + ')', detail: w.body, written: out });
    chunk.forEach((it) => { out[it.col] += 1; });
  }
  return json(res, 200, out);
}

const ICONS = {
  articles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H16l4 4v10.5A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M15 4v5h5"/><path d="M8 13h8M8 16.5h5"/></svg>',
  tools: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6.5a3.5 3.5 0 0 0 4.6 4.6l-8.2 8.2a2.1 2.1 0 0 1-3-3z"/><path d="M17.5 3.2 20.8 6.5 18 9.3l-3.3-3.3z"/><path d="M6.2 4.5 9 7.3 6.6 9.7 3.8 6.9a2 2 0 0 1 2.4-2.4z"/></svg>',
  games: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="19" height="10.5" rx="4.5"/><path d="M7 10.5v3.5M5.2 12.2h3.6"/><circle cx="16" cy="11.4" r="1"/><circle cx="18.2" cy="13.6" r="1"/></svg>',
  courses: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9a3 3 0 0 1 3 3v11a2.5 2.5 0 0 0-2.5-2.5H3z"/><path d="M21 6.5A1.5 1.5 0 0 0 19.5 5H15a3 3 0 0 0-3 3v11a2.5 2.5 0 0 1 2.5-2.5H21z"/></svg>',
  agents: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 8V4.5"/><circle cx="12" cy="3.4" r="1.3"/><circle cx="9" cy="13" r="1.1"/><circle cx="15" cy="13" r="1.1"/><path d="M9.5 16.5h5"/></svg>',
  education: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 8.6 12 4.3l9.2 4.3L12 12.9z"/><path d="M6.2 10.7v4.6c0 1.6 2.6 2.9 5.8 2.9s5.8-1.3 5.8-2.9v-4.6"/><path d="M21.2 8.6v5.2"/></svg>',
};

const ADMIN_BASE = `<style>
:root{--p:#0284C7;--cy:#06B6D4;--ink:#0F172A;--mut:#64748B;--mut2:#94A3B8;--bd:#E8EDF3;--card:#fff;--bg:#F6F9FC}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{font-family:'Cairo',system-ui,-apple-system,'Segoe UI',sans-serif;background:#F6F9FC;color:var(--ink);min-height:100vh;-webkit-font-smoothing:antialiased}
a{color:inherit}
</style>`;

function adminDoc(opts) {
  const o = opts || {};
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title || 'لوحة التحكم')}</title>
<meta name="robots" content="noindex,nofollow">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
${ADMIN_BASE}${o.css || ''}
</head><body>${o.body || ''}${o.scripts || ''}</body></html>`;
}

// One page per agent account: /admin/a/<slug>. Each agent writes on his own cards only; the
// Firestore rules on agentCards/{slug} are what stop him from touching anyone else's card.
// The accounts that exist. An agent without one still has a card page the admin can open.
// Agents whose photo is not in web/agents yet: the list shows the initial instead of a broken image.
const AGENT_NO_PHOTO = new Set(['loay']);
// كروت ظاهرة على اللوحة بس مقفولة: مش بتفتح.
const LOCKED_SLUGS = new Set(['maryam','youssef']);
const AGENT_ACCOUNTS = {
  kareem: { email: 'kareem.youtube@agents.codeandai.app', ownerUid: 'DHmrsjVdg4eJwSzyndyAwnMVer13' },
  // كارت وكيل تليجرام على اللوحة الحقيقية: agentCards/telegram/cards/status في مشروع الموقع.
  amr: {
    board: {
      project: PROJECT,
      key: KEY,
      collection: 'agentCards/telegram/cards',
      doc: 'status',
    },
  },
};
let AGENT_PAGES = null;
function agentPages() {
  if (AGENT_PAGES) return AGENT_PAGES;
  const out = {};
  AGENT_TREE.forEach(([deptId, deptName, subs]) => {
    subs.forEach(([sub, person]) => {
      const slug = AGENT_IMG[person];
      if (!slug) return;
      const acc = AGENT_ACCOUNTS[slug] || {};
      out[slug] = { name: person, dept: deptName, sub, email: acc.email || '', ownerUid: acc.ownerUid || '', board: acc.board || null, photo: !AGENT_NO_PHOTO.has(slug) };
    });
  });
  // لؤي (خطط الكورسات) من وكلاء آدم: مالوش صف في شجرة اللوحة، وله صفحة كارت زي الباقي.
  if (!out.loay) out.loay = { name: 'لؤي', dept: 'منشئ المحتوى', sub: 'خطط الكورسات', email: '', ownerUid: '', board: null, photo: true };
  AGENT_PAGES = out;
  return out;
}
const readCard = require('./_lib/cardread');
const renderAgentPage = require('./_lib/agentpage')({ adminDoc, esc, readCard });
const renderAserPage = require('./_lib/aserpage')({ adminDoc, esc });

// وكلاء آسر على اللوحة الحقيقية: إحدى عشر وكيل موجودين أصلًا في شجرة الوكلاء، وآسر هو اللي
// بيتعامل عليهم. كروتهم من نوعين بس — كارت الحالة وكارت المشاكل — بمصفوفة بنود حرة
// ({h} عنوان، أو {t,v,n} صف)، والكتابة عليهم للحساب المصرّح له وللإدارة.
const ASER_AGENTS = [
  ['ziad', 'هكر'],
  ['hoda', 'التعليم'], ['dina', 'التعليم'], ['tarek', 'التعليم'], ['nour', 'التعليم'], ['ramy', 'التعليم'],
  ['laila', 'الكورسات'], ['hossam', 'البرامج التعليمية'],
  ['khaled', 'البرمجة'], ['ibrahim', 'البرمجة'], ['fady', 'البرمجة'],
];
const ASER_SLUGS = ASER_AGENTS.map((x) => x[0]);
const ASER_CARDS = [
  { key: 'status', title: 'كارت الحالة', dot: '#0284C7' },
  { key: 'issues', title: 'كارت المشاكل', dot: '#DB2777' },
];
// الحساب المصرّح له بكروت آسر: يتعرف بالإيميل اللي في التوكن.
const ASER_EDIT_EMAIL = 'islam.atef.sec@gmail.com';
// صفحة وكيل المقالات (سارة): كارت واحد بمصفوفة صفوف زي صفحات آسر.
const SARA_EDIT_EMAIL = '';
const renderKareem = require('./_lib/kareem')({ adminDoc, esc });
const renderBelal = require('./_lib/belal')({ adminDoc, esc });
const renderWorks = require('./_lib/works')({ adminDoc, esc });
const renderTelegram = require('./_lib/telegram')({ adminDoc, esc, readCard });
// خريطة صاحب الكارت: سلاج → إيميل حساب الوكيل اللي بيكتب كارته هو بس.
const { agentCardOwner } = require('./_lib/cardowners');
const WORK_SLUGS = new Set(['mahmoud','medhat','hesham']);
// إيميل حساب كل وكيل في صفحات الشغل — بيظهر له فورم الدخول فيقدر يكتب كارته هو.
// حساب ياسين الداخلي — بيظهر له فورم الدخول فيقدر يكتب كارته هو.
const YASSIN_EDIT_EMAIL = 'agent.yassin@codeai.local';
const SAMEH_EDIT_EMAIL = 'agent.sameh@codeai.local';
const WORK_EDIT_EMAIL = {
  medhat: 'agent.medhat@codeai.local',
  mahmoud: 'agent.mahmoud@codeai.local',
};
// وكلاء آدم اللي صفحاتهم لسه فاضية: نفس صفحة الكارت الحر عشان يقدروا يضيفوا كروت.
const ADAM_SLUGS = ['taha','ahmed','mina','sameh','maryam','youssef','loay'];

const PANEL_CSS = `<style>
*{box-sizing:border-box}
body{background:#F4F7FB}
.wrap{display:grid;grid-template-columns:1fr;min-height:100vh}
@media(min-width:1024px){.wrap{grid-template-columns:236px 1fr}}
/* sidebar */
.sb{background:#fff;border-left:1px solid #E9EFF6;padding:16px 14px;display:flex;flex-direction:column;gap:6px}
@media(min-width:1024px){.sb{position:sticky;top:0;height:100vh}}
.sb .brand{display:flex;align-items:center;gap:9px;margin:2px 4px 16px}
.sb .brand img{width:32px;height:32px;border-radius:9px;object-fit:cover;background:#E0F2FE}
.sb .brand b{font-size:15px;font-weight:900;letter-spacing:-.2px}
.sb a,.sb span.it{display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:13px;font-size:13.5px;font-weight:800;color:#475569;text-decoration:none}
.sb a svg,.sb span.it svg{width:19px;height:19px;flex:none;color:#94A3B8}
.sb .on{background:#EAF6FE;color:#0284C7;box-shadow:inset 3px 0 0 #0284C7}
.sb .on svg{color:#0284C7}
@media(max-width:1023px){
  .sb{position:fixed;top:0;bottom:0;right:0;width:250px;z-index:60;transform:translateX(105%);transition:transform .22s ease;box-shadow:0 0 40px rgba(15,23,42,.18)}
  body.nav .sb{transform:none}
  .scrim{position:fixed;inset:0;background:rgba(15,23,42,.35);z-index:50;display:none}
  body.nav .scrim{display:block}
}
@media(min-width:1024px){.scrim{display:none!important}}
/* topbar */
.tb{display:flex;align-items:center;gap:10px;background:#fff;border-bottom:1px solid #E9EFF6;padding:10px 14px;position:sticky;top:0;z-index:40}
.burger{display:grid;place-items:center;width:38px;height:38px;border-radius:11px;border:1px solid #E9EFF6;background:#fff;color:#0F172A}
@media(min-width:1024px){.burger{display:none}}
.who2{display:flex;align-items:center;gap:9px}
.who2 .av{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(150deg,#0284C7,#06B6D4);color:#fff;font-weight:900;font-size:13px}
.who2 .nm{line-height:1.15}
.who2 .nm b{display:block;font-size:13px;font-weight:900}
.who2 .nm small{display:block;font-size:11px;color:#94A3B8;font-weight:700}
.ib2{position:relative;width:38px;height:38px;border-radius:11px;border:1px solid #E9EFF6;background:#fff;display:grid;place-items:center;color:#475569}
.ib2 svg{width:19px;height:19px}
.ib2 .bdg{position:absolute;top:-5px;inset-inline-start:-5px;min-width:18px;height:18px;border-radius:9px;background:#EF4444;color:#fff;font-size:10.5px;font-weight:900;display:grid;place-items:center;padding:0 4px}
.srch{flex:1;max-width:460px;margin-inline-start:auto;display:flex;align-items:center;gap:8px;background:#F4F7FB;border:1px solid #E9EFF6;border-radius:13px;padding:9px 13px;color:#94A3B8}
.srch input{border:0;background:transparent;outline:none;font:inherit;font-size:13px;color:#0F172A;width:100%}
.srch svg{width:17px;height:17px;flex:none}
@media(max-width:720px){.srch{display:none}}
/* content */
.mn{padding:14px}
@media(min-width:1024px){.mn{padding:16px 20px}}
.banner{position:relative;overflow:hidden;border-radius:20px;padding:18px;background:linear-gradient(115deg,#0EA5E9 0%,#38BDF8 45%,#7DD3FC 100%);color:#fff;display:flex;flex-direction:column;gap:14px;isolation:isolate}
@media(min-width:900px){.banner{flex-direction:row;align-items:center;justify-content:space-between;padding:18px 24px}}
.banner .deco{position:absolute;inset-inline-end:-14px;bottom:-26px;font-size:104px;opacity:.10;line-height:1;pointer-events:none;z-index:0;filter:saturate(.6)}
.banner h1{margin:0;font-size:21px;font-weight:900}
@media(min-width:900px){.banner h1{font-size:25px}}
.banner p{margin:6px 0 0;font-size:12.5px;color:rgba(255,255,255,.95);max-width:520px;line-height:1.7}
.banner .acts{display:flex;align-items:center;gap:9px;flex-wrap:wrap;position:relative;z-index:1}
.btnp{display:inline-flex;align-items:center;gap:7px;background:#fff;color:#0369A1;border:0;border-radius:12px;padding:11px 16px;font:inherit;font-weight:900;font-size:13px;box-shadow:0 6px 16px rgba(3,105,161,.22)}
.selp{display:inline-flex;align-items:center;gap:7px;background:rgba(255,255,255,.22);color:#fff;border:1px solid rgba(255,255,255,.5);border-radius:12px;padding:10px 13px;font:inherit;font-weight:800;font-size:12.5px}
/* stat cards */
.sts{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:14px}
@media(min-width:720px){.sts{grid-template-columns:repeat(3,1fr)}}
@media(min-width:1180px){.sts{grid-template-columns:repeat(6,1fr)}}
.st{background:#fff;border:1px solid #EFF3F8;border-radius:18px;padding:12px;box-shadow:0 6px 18px rgba(15,23,42,.05)}
.st .ic{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;margin-bottom:8px}
.st .ic svg{width:21px;height:21px}
.st .n{font-size:26px;font-weight:900;line-height:1;letter-spacing:-.5px}
.st .l{font-size:12.5px;color:#64748B;font-weight:800;margin-top:4px}
.st .s{font-size:11px;color:#94A3B8;margin-top:6px;font-weight:700}
/* cards */
.grid2{display:grid;grid-template-columns:1fr;gap:12px;margin-top:12px}
@media(min-width:1024px){.grid2{grid-template-columns:1.55fr 1fr}}
.grid3{display:grid;grid-template-columns:1fr;gap:12px;margin-top:12px}
@media(min-width:1024px){.grid3{grid-template-columns:1fr 1.6fr 1fr}}
.cd{background:#fff;border:1px solid #EFF3F8;border-radius:18px;padding:13px;box-shadow:0 6px 18px rgba(15,23,42,.05)}
.cd h2{margin:0 0 12px;font-size:14.5px;font-weight:900;display:flex;align-items:center;gap:7px}
.cd h2 svg{width:17px;height:17px;color:#0284C7}
.tabs{display:flex;gap:6px;margin-bottom:10px}
.tabs a{font-size:11.5px;font-weight:800;padding:6px 12px;border-radius:9px;text-decoration:none;color:#64748B;background:#F4F7FB}
.tabs a.on{background:#0284C7;color:#fff}
.don{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.don .big{font-size:22px;font-weight:900}
.pb{margin-top:9px}
.pb .rw{display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;color:#475569;margin-bottom:5px}
.pb .tr{height:7px;border-radius:6px;background:#EEF3F8;overflow:hidden}
.pb .fl{height:100%;border-radius:6px;background:linear-gradient(90deg,#0284C7,#38BDF8)}
.qa{display:flex;flex-direction:column;gap:9px}
.qa a{display:flex;align-items:center;justify-content:space-between;gap:8px;border-radius:13px;padding:12px 14px;font-size:13px;font-weight:900;text-decoration:none}
.qa .q1{background:#EAF6FE;color:#0369A1}
.qa .q2{background:#EDE9FE;color:#5B21B6}
.qa .q3{background:#DCFCE7;color:#166534}
.feed{display:flex;flex-direction:column;gap:11px}
.feed .it{display:flex;gap:9px;align-items:flex-start}
.feed .it .ic{width:30px;height:30px;border-radius:9px;background:#F1F7FD;color:#0284C7;display:grid;place-items:center;flex:none}
.feed .it .ic svg{width:15px;height:15px}
.feed .it b{font-size:12.5px;font-weight:800;display:block;line-height:1.5}
.feed .it small{font-size:11px;color:#94A3B8}
.tbl{width:100%;border-collapse:collapse;font-size:12.5px}
.tbl th{text-align:right;color:#94A3B8;font-size:11px;font-weight:800;padding:6px 4px}
.tbl td{padding:8px 4px;border-top:1px solid #F1F5F9;font-weight:700}
.bar{height:7px;border-radius:6px;background:#EEF3F8;overflow:hidden;min-width:70px}
.bar i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,#0284C7,#38BDF8)}
.chip{display:inline-block;border-radius:8px;padding:3px 9px;font-size:10.5px;font-weight:900}
.chip.g{background:#ECFDF5;color:#047857}.chip.o{background:#FFF7ED;color:#C2410C}
.note{font-size:11px;color:#94A3B8;margin-top:10px;line-height:1.6}
/* logout + users */
.lo{display:inline-flex;align-items:center;gap:6px;border:1px solid #E9EFF6;background:#fff;color:#475569;border-radius:11px;padding:9px 13px;font-size:12.5px;font-weight:900;text-decoration:none;white-space:nowrap}
.lo:hover{background:#FEF2F2;border-color:#FECACA;color:#B91C1C}
.utw{display:none;overflow-x:auto;margin-top:12px}
.ulist{display:flex;flex-direction:column;gap:10px;margin-top:12px}
@media(min-width:900px){.utw{display:block}.ulist{display:none}}
.utbl{width:100%;border-collapse:collapse;font-size:12.5px}
.utbl th{text-align:right;color:#94A3B8;font-size:11px;font-weight:800;padding:8px 6px;white-space:nowrap;border-bottom:1px solid #EFF3F8}
.utbl td{padding:10px 6px;border-bottom:1px solid #F4F7FB;font-weight:700;vertical-align:middle}
.utbl tr.ud{display:none}
.utbl tr.ud.open{display:table-row}
.utbl tr.ud td{background:#F8FBFF;padding:0 6px 12px}
.uph{width:32px;height:32px;border-radius:50%;object-fit:cover;background:#E0F2FE;display:grid;place-items:center;font-weight:900;font-size:12px;color:#0369A1;flex:none}
.uwho{display:flex;align-items:center;gap:9px;min-width:150px}
.uwho b{display:block;font-size:12.5px;font-weight:900;line-height:1.3}
.uwho small{display:block;font-size:10.5px;color:#94A3B8;font-weight:700;direction:ltr;text-align:right}
.ucd{background:#fff;border:1px solid #EFF3F8;border-radius:16px;padding:12px;box-shadow:0 6px 18px rgba(15,23,42,.05)}
.ucd .top{display:flex;align-items:center;gap:10px}
.ucd .top .nm2{flex:1;min-width:0}
.ucd .top .nm2 b{display:block;font-size:13.5px;font-weight:900}
.ucd .top .nm2 small{display:block;font-size:11px;color:#94A3B8;font-weight:700;direction:ltr;text-align:right;overflow:hidden;text-overflow:ellipsis}
.ucd .kv{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.ucd .kv span{background:#F4F7FB;border-radius:9px;padding:5px 9px;font-size:11px;font-weight:800;color:#475569}
.ub{display:inline-flex;align-items:center;gap:5px;border:1px solid #E2E8F0;background:#fff;color:#0369A1;border-radius:9px;padding:6px 10px;font:inherit;font-size:11.5px;font-weight:900;cursor:pointer;white-space:nowrap}
.grd{display:grid;grid-template-columns:1fr;gap:10px}
@media(min-width:560px){.grd{grid-template-columns:repeat(3,1fr)}}
.gcard{background:#fff;border:1px solid #EFF3F8;border-radius:14px;padding:18px 14px;text-align:center;font-size:14px;font-weight:900;color:#0F172A}
a.st{text-decoration:none;color:inherit}
a.gcard{text-decoration:none;color:#0F172A}
body{background:#F2F7FD}
.mn{background:radial-gradient(1100px 260px at 82% -70px,rgba(56,189,248,.30),transparent 72%),radial-gradient(900px 220px at 12% -80px,rgba(129,140,248,.22),transparent 72%),linear-gradient(180deg,#EAF4FF 0,#F5FAFF 300px,#F8FBFF 100%);background-repeat:no-repeat}
.st{background:linear-gradient(160deg,#fff 50%,var(--wash,#F4F9FF) 100%)}
.abn{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:linear-gradient(135deg,#E0F2FE,#F8FBFF);border:1px solid #DBEAFE;border-radius:18px;padding:16px;margin-bottom:14px}
.abn h2{font-size:18px;font-weight:900;color:#0F172A}
.k4{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}
@media(min-width:760px){.k4{grid-template-columns:repeat(4,1fr)}}
.k4c{background:#fff;border:1px solid #EFF3F8;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:2px;align-items:flex-start}
.k4c b{font-size:22px;font-weight:900;color:#0F172A;line-height:1.2}
.k4c span{font-size:12.5px;font-weight:800;color:#334155}
.k4c small{font-size:11px;color:#94A3B8;font-weight:700}
.k4i{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;margin-bottom:6px}
.dgrid{display:grid;grid-template-columns:1fr;gap:12px}
@media(min-width:760px){.dgrid{grid-template-columns:1fr 1fr}}
.dblk{background:#fff;border:1px solid #EFF3F8;border-radius:16px;padding:0;overflow:hidden;border-inline-start:4px solid var(--c,#0284C7)}
.dblk>summary{list-style:none;cursor:pointer}
.dblk>summary::-webkit-details-marker{display:none}
.dbh{display:flex;align-items:center;gap:10px;padding:14px 12px}
.dbi{flex:none;width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:var(--c,#0284C7);color:#fff;font-size:14px;font-weight:900}
.dbt{flex:1;min-width:0;font-size:14.5px;font-weight:900;color:#0F172A}
.dbh i{font-style:normal;font-size:12px;font-weight:900;color:var(--c,#0284C7)}
.cv{flex:none;font-size:13px;color:#94A3B8}
.dblk[open] .cv{transform:rotate(180deg)}
.dblk .arow{margin:0 12px}
.dblk .arow:last-child{margin-bottom:10px}
.arow{display:flex;align-items:center;gap:10px;padding:9px 4px;border-radius:10px;text-decoration:none;color:inherit}
.arow:hover{background:#F8FBFF}
.aav{flex:none;width:34px;height:34px;border-radius:50%;overflow:hidden;background:#E0F2FE;color:#0369A1;display:grid;place-items:center;font-size:11px;font-weight:900}
.aav img{width:100%;height:100%;object-fit:cover;display:block}
.anm{flex:1;min-width:0}
.anm b{display:block;font-size:13.5px;font-weight:900;color:#0F172A}
.anm i{display:block;font-style:normal;font-size:11px;color:#64748B;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ach{flex:none;font-size:10.5px;font-weight:900;border-radius:99px;padding:3px 8px;background:#F1F5F9;color:#64748B}
.abar{flex:none;width:64px;height:6px;border-radius:99px;background:#F1F5F9;overflow:hidden}
.abar i{display:block;height:100%;background:#BFDBFE}
.cd2{background:#fff;border:1px solid #EFF3F8;border-radius:16px;padding:14px;margin-top:12px}
.h2r h2{font-size:15px;font-weight:900;margin:0 0 8px;color:#0F172A}
.ed{border:1px solid #EFF3F8;border-radius:14px;background:#fff;padding:0;margin-bottom:10px}
.ed>summary{cursor:pointer;padding:14px;font-size:14px;font-weight:900;color:#0F172A;display:flex;justify-content:space-between;gap:10px;align-items:center;list-style:none}
.ed>summary::-webkit-details-marker{display:none}
.ed>summary i{font-style:normal;font-size:12px;color:#64748B;font-weight:700}
.edf{display:grid;grid-template-columns:1fr;gap:10px;padding:0 14px 14px}
@media(min-width:640px){.edf{grid-template-columns:1fr 1fr}}
.edf label{display:flex;flex-direction:column;gap:5px;font-size:12px;font-weight:800;color:#334155}
.edf input,.edf select,.edf textarea{font-family:inherit;font-size:13px;padding:9px 10px;border:1px solid #E2E8F0;border-radius:10px;background:#F8FAFC;color:#0F172A;width:100%}
.edf textarea{min-height:80px;line-height:1.6}
.edf .wide{grid-column:1/-1}
.edf .row{grid-column:1/-1;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.btn3{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:10px;padding:9px 14px;font-family:inherit;font-size:13px;font-weight:900;cursor:pointer}
.btn3.cy{background:#06B6D4;color:#04222B}
.btn3.rd{background:#FEE2E2;color:#B91C1C}
.im{font-size:12px;font-weight:800;color:#059669}
.stt{display:inline-block;font-size:11px;font-weight:900;border-radius:99px;padding:2px 9px;background:#FEF3C7;color:#92400E}
a.gcard:hover{border-color:#BFDBFE;background:#F8FBFF}
.sect{display:grid;grid-template-columns:1fr;gap:10px;margin-top:4px}
@media(min-width:560px){.sect{grid-template-columns:repeat(2,1fr)}}
.sbtn{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#fff;border:1px solid #EFF3F8;border-radius:14px;padding:16px 14px;font-size:14px;font-weight:900;color:#0F172A;text-decoration:none}
.sbtn:hover{border-color:#BFDBFE;background:#F8FBFF}
.sba{color:#2563EB;font-weight:900}
.bk{margin-bottom:12px;font-size:13px;font-weight:800}
.bk a{color:#2563EB;text-decoration:none}
.elist{display:grid;grid-template-columns:1fr;gap:10px}
@media(min-width:560px){.elist{grid-template-columns:repeat(2,1fr)}}
.eitem{display:flex;flex-direction:column;gap:4px;background:#fff;border:1px solid #EFF3F8;border-radius:14px;padding:14px;text-decoration:none;color:#0F172A}
.eitem b{font-size:14px;font-weight:900}
.eitem small{font-size:12px;color:#64748B}
.stn{align-items:flex-start}
.stn .l{margin-top:10px;font-size:13px;color:#0F172A}
.vt{display:flex;align-items:baseline;gap:8px;margin-bottom:10px}
.vt b{font-size:34px;font-weight:900;line-height:1;letter-spacing:-1px}
.vt span{font-size:11.5px;color:#94A3B8;font-weight:800}
.vsplit{display:flex;gap:10px;margin-bottom:4px}
.vsp{flex:1;background:#F8FBFF;border:1px solid #EEF3F8;border-radius:12px;padding:9px 11px}
.vsp i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-inline-end:6px}
.vsp i.vm{background:#0284C7}.vsp i.vg{background:#94A3B8}
.vsp span{font-size:11px;color:#64748B;font-weight:800}
.vsp b{display:block;font-size:19px;font-weight:900;margin-top:3px}
.vrow{display:flex;justify-content:space-between;align-items:center;border-top:1px solid #F1F5F9;padding:8px 0 0;margin-top:8px;font-size:12.5px;font-weight:800;color:#475569}
.vrow b{font-size:14px;color:#0F172A}
.vrow{flex-wrap:wrap;gap:2px 10px}
.vmini{font-size:10.5px;color:#94A3B8;font-weight:800;flex-basis:100%}
.perf2{display:grid;grid-template-columns:1fr;gap:12px}
.perf2 .cd{box-shadow:none;border:1px solid #EFF3F8}
.perf2 .cd h2 svg,.cd h2 svg{width:17px;height:17px;flex:none}
.perf2 .vtabs{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
.perf2 .vtabs a{text-align:center}
@media(min-width:520px){.perf2 .vtabs{grid-template-columns:repeat(4,1fr)}}
.vtabs{flex-wrap:wrap}
.vchart{display:flex;align-items:flex-end;gap:2px;height:64px;margin:8px 0 4px;padding-top:4px}
.vchart i{display:block;flex:1;max-width:16px;background:linear-gradient(180deg,#38BDF8,#0284C7);border-radius:3px;opacity:.85}
.vchart.few{gap:8px}
.vempty{background:#F8FBFF;border:1px dashed #DBE7F3;border-radius:10px;padding:14px;text-align:center;font-size:11.5px;font-weight:800;color:#94A3B8;margin:8px 0 4px}
.ga0{background:#F8FBFF;border:1px dashed #DBE7F3;border-radius:12px;padding:12px;font-size:12px;font-weight:800;color:#64748B;line-height:1.7}
.vgrp{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;align-items:center}
.vgt{font-size:10.5px;font-weight:900;color:#94A3B8;flex-basis:100%}
.vcc{background:#F4F7FB;border-radius:9px;padding:5px 9px;font-size:11px;font-weight:900;color:#475569}
.vcc i{font-style:normal;color:#94A3B8;margin-inline-end:5px}
.vc0{color:#94A3B8}
.udh{font-size:11px;font-weight:900;color:#94A3B8;margin:12px 0 2px}
.ucd .ud{display:none}
.ucd .ud.open{display:block}
.udg{display:grid;grid-template-columns:1fr;gap:6px 14px;padding:10px 0 2px}
@media(min-width:640px){.udg{grid-template-columns:1fr 1fr}}
.udg .f{display:flex;justify-content:space-between;gap:10px;font-size:11.5px;padding:5px 8px;background:#fff;border:1px solid #EEF3F8;border-radius:9px}
.udg .f i{color:#94A3B8;font-style:normal;font-weight:800}
.udg .f b{font-weight:900;color:#0F172A;word-break:break-word;text-align:left}
.ue{margin-top:10px;border-top:1px dashed #E2E8F0;padding-top:12px}
.uer{display:grid;grid-template-columns:1fr 1fr;gap:8px}
@media(min-width:760px){.uer{grid-template-columns:repeat(5,1fr)}}
.uer label{display:block;font-size:11px;font-weight:800;color:#64748B}
.uer input,.uer select{width:100%;margin-top:4px;border:1px solid #E2E8F0;border-radius:9px;padding:7px 9px;font:inherit;font-size:12.5px;font-weight:700;background:#fff;color:#0F172A}
.pm{width:100%;border-collapse:collapse;margin-top:10px;font-size:11.5px}
.pm th{text-align:center;color:#94A3B8;font-size:10.5px;font-weight:800;padding:5px}
.pm th:first-child{text-align:right}
.pm td{padding:4px 5px;border-top:1px solid #F1F5F9;font-weight:800;text-align:center}
.pm td:first-child{text-align:right;color:#475569}
.pm input{width:16px;height:16px;accent-color:#0284C7}
.ueb{display:flex;align-items:center;gap:10px;margin-top:10px}
.ubs{border:0;background:#0284C7;color:#fff;border-radius:10px;padding:9px 16px;font:inherit;font-size:12.5px;font-weight:900;cursor:pointer}
.ubs:disabled{opacity:.6}
.umsg{font-size:11.5px;font-weight:800;color:#0369A1}
.uerr{background:#FEF2F2;border:1px solid #FECACA;color:#B91C1C;border-radius:12px;padding:10px 12px;font-size:12px;font-weight:800;margin-top:10px}
</style>`;

const SI = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11 12 4l8 7v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="M9.5 20v-5h5v5"/></svg>',
  doc: ICONS.articles, course: ICONS.courses, game: ICONS.games, tool: ICONS.tools, exam: ICONS.education, edu: ICONS.education,
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><path d="M16.5 5.6a3 3 0 0 1 0 5.6"/><path d="M17.5 14.8c2 .5 3.5 2.2 3.5 4.7"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 8a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 3.6h.1A1.7 1.7 0 0 0 10 2.1V2a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 14 18 8"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/></svg>',
  expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9"/><path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9"/><path d="M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15"/><path d="M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 15 4-5 3 3 4-6"/></svg>',
  act: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3 5.5 13H11l-1 8 8-10.5H12z"/></svg>',
};

function relTime(v) {
  const t = Date.parse(v);
  if (!t) return '';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'الآن';
  if (m < 60) return `منذ ${m} دقيقة`;
  const h = Math.round(m / 60);
  if (h < 24) return `منذ ${h} ساعة`;
  const d = Math.round(h / 24);
  if (d === 1) return 'منذ يوم';
  if (d < 30) return `منذ ${d} يوم`;
  return new Date(t).toISOString().slice(0, 10);
}

function lineChart(days, counts) {
  const W = 640, H = 160, P = 24;
  const max = Math.max(1, ...counts);
  const step = counts.length > 1 ? (W - P * 2) / (counts.length - 1) : 0;
  const pts = counts.map((c, i) => [P + i * step, H - P - (c / max) * (H - P * 2)]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = line + ` L${(P + (counts.length - 1) * step).toFixed(1)} ${H - P} L${P} ${H - P} Z`;
  const ticks = [0, 0.5, 1].map((f) => `<line x1="${P}" x2="${W - P}" y1="${(H - P - f * (H - P * 2)).toFixed(1)}" y2="${(H - P - f * (H - P * 2)).toFixed(1)}" stroke="#EEF3F8" stroke-width="1"/>`).join('');
  const labels = counts.length ? `<text x="${P}" y="${H - 6}" font-size="10" fill="#94A3B8">أقدم</text><text x="${W - P}" y="${H - 6}" font-size="10" fill="#94A3B8" text-anchor="end">اليوم</text>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${ticks}
  <path d="${area}" fill="rgba(56,189,248,.16)"/>
  <path d="${line}" fill="none" stroke="#0284C7" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
  ${pts.filter((_, i) => i % Math.ceil(counts.length / 8) === 0).map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.2" fill="#0284C7"/>`).join('')}
  ${labels}</svg>`;
}

function donut(pct) {
  const r = 52, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
  return `<svg viewBox="0 0 130 130" style="width:120px;height:120px;flex:none">
  <circle cx="65" cy="65" r="${r}" fill="none" stroke="#EEF3F8" stroke-width="14"/>
  <circle cx="65" cy="65" r="${r}" fill="none" stroke="#0284C7" stroke-width="14" stroke-linecap="round"
    stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 65 65)"/>
  <text x="65" y="61" text-anchor="middle" font-size="24" font-weight="900" fill="#0F172A">${pct}%</text>
  <text x="65" y="80" text-anchor="middle" font-size="10.5" font-weight="800" fill="#94A3B8">معدل الإنجاز</text></svg>`;
}


// Shared chrome: sidebar + top bar. active = the nav label to highlight.
function shell(active, inner) {
  const items = [
    ['الرئيسية', SI.home, '/admin'],
    ['المقالات', SI.doc, '/admin/articles'],
    ['الكورسات', SI.course, '/admin/courses'],
    ['الألعاب', SI.game, '/admin/games'],
    ['الأدوات', SI.tool, '/admin/tools'],
    ['تعليم', SI.edu, '/admin/education'],
    ['المستخدمون', SI.users, '/admin/users'],
    ['الوكلاء', SI.users, '/admin/agents'],
    ['الإعدادات', SI.gear, ''],
  ];
  const nav = items.map(([l, ic, href]) => {
    const cls = 'it' + (l === active ? ' on' : '');
    return href ? `<a class="${cls}" href="${href}">${ic}${esc(l)}</a>` : `<span class="${cls}">${ic}${esc(l)}</span>`;
  }).join('');
  return `<div class="wrap">
  <div class="scrim" onclick="document.body.classList.remove('nav')"></div>
  <aside class="sb">
    <div class="brand"><img src="/t/assets/images/logo.webp" alt="" onerror="this.style.display='none'"><b>Code&amp;AI</b></div>
    ${nav}
  </aside>
  <div>
    <div class="tb">
      <button class="burger" onclick="document.body.classList.toggle('nav')" aria-label="القائمة">☰</button>
      <div class="who2">
        <span class="av">EA</span>
        <span class="nm"><b>Eslam Atef</b><small>مدير النظام</small></span>
        <a class="lo" href="https://eslamatef-sepia.vercel.app" target="_blank" rel="noopener">الموقع</a>
        <a class="lo" href="/admin/logout">خروج</a>
      </div>
      <div class="srch">${SI.search}<input placeholder="ابحث في المنصة..."></div>
    </div>
    <div class="mn">${inner}</div>
  </div></div>`;
}

// Reads `users` straight from Firestore with the signed-in admin's own ID token, so the
// Firestore rules (admin-only read) decide who sees it. Nothing is cached or faked: if the
// read fails the page says so and shows no numbers.
const USERS_JS = `
var KEY=${JSON.stringify(KEY)}, PROJ=${JSON.stringify(PROJECT)};
function uesc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function uval(f){if(!f)return null;
 if(f.stringValue!==undefined)return f.stringValue;
 if(f.integerValue!==undefined)return Number(f.integerValue);
 if(f.doubleValue!==undefined)return f.doubleValue;
 if(f.booleanValue!==undefined)return f.booleanValue;
 if(f.timestampValue!==undefined)return f.timestampValue;
 if(f.arrayValue!==undefined)return (f.arrayValue.values||[]).map(uval);
 if(f.mapValue!==undefined){var o={},m=f.mapValue.fields||{};for(var k in m)o[k]=uval(m[k]);return o;}
 return null;}
function uflat(F){var o={};for(var k in (F||{}))o[k]=uval(F[k]);return o;}
function uday(v){if(!v)return '';var d=new Date(v);if(isNaN(d))return '';return d.toISOString().slice(0,10);}
function udt(v){if(!v)return '';var d=new Date(v);if(isNaN(d))return '';return d.toISOString().slice(0,16).replace('T',' ');}
var SECTIONS=[['articles','المقالات'],['courses','الكورسات'],['games','الألعاب'],['tools','الأدوات'],['exams','تعليم']];
function uEdit(f,id){
 var name=f.name||f.displayName||'', perms=f.perms||{};
 var rows=SECTIONS.map(function(sec){
  var p=(perms&&perms[sec[0]])||{};
  return '<tr><td>'+uesc(sec[1])+'</td>'+['add','edit','delete'].map(function(a){
   return '<td><input type="checkbox" name="p_'+sec[0]+'_'+a+'"'+(p[a]?' checked':'')+'></td>';
  }).join('')+'</tr>';
 }).join('');
 return '<form class="ue" data-uid="'+uesc(id)+'">'+
  '<div class="uer">'+
  '<label>الاسم<input name="name" value="'+uesc(name)+'"></label>'+
  '<label>الهاتف<input name="phone" value="'+uesc(f.phone||'')+'"></label>'+
  '<label>واتساب<input name="whatsapp" value="'+uesc(f.whatsapp||'')+'"></label>'+
  '<label>الدولة<input name="country" value="'+uesc(f.country||'')+'"></label>'+
  '<label>الصلاحية<select name="role"><option value="student"'+(f.role==='admin'?'':' selected')+'>طالب</option><option value="admin"'+(f.role==='admin'?' selected':'')+'>أدمن كامل</option></select></label>'+
  '</div>'+
  '<table class="pm"><thead><tr><th>القسم</th><th>إضافة</th><th>تعديل</th><th>حذف</th></tr></thead><tbody>'+rows+'</tbody></table>'+
  '<div class="ueb"><button class="ubs" type="submit">حفظ التعديلات</button><span class="umsg"></span></div>'+
 '</form>';
}
function ufield(k,v){return '<div class="f"><i>'+uesc(k)+'</i><b>'+uesc(v===''||v==null?'—':(typeof v==='object'?JSON.stringify(v):String(v)))+'</b></div>';}
function ufields(f,id){
 // perms is shown as the readable section table inside the form, never as raw JSON.
 var known={name:1,displayName:1,email:1,role:1,createdAt:1,lastLogin:1,country:1,phone:1,whatsapp:1,quizzesCount:1,challengesCount:1,lastActive:1,updatedAt:1,uid:1,photoUrl:1,perms:1};
 var out=[['الدولة',f.country],['الهاتف',f.phone],['واتساب',f.whatsapp],['عدد الاختبارات',f.quizzesCount],['عدد التحديات',f.challengesCount],['آخر نشاط',udt(f.lastActive)],['آخر تحديث للمستند',udt(f.updatedAt)],['معرّف المستخدم',f.uid||id]];
 for(var k in f){
  if(known[k]) continue;
  var v=f[k];
  if(v&&typeof v==='object') continue; // internal structures (perms and the like) stay out of the page
  out.push([k,v]);
 }
 return uEdit(f,id)+'<div class="udh">بيانات أخرى (للقراءة)</div><div class="udg">'+out.map(function(p){return ufield(p[0],p[1]);}).join('')+'</div>';
}
function uavatar(f,name){
 if(f.photoUrl) return '<img class="uph" src="'+uesc(f.photoUrl)+'" alt="">';
 return '<span class="uph">'+uesc(String(name||'?').trim().slice(0,1))+'</span>';
}
// The number of accounts comes from a count() aggregation (1 read per 1000 documents, not one
// read per account), and the rows come 50 at a time. A «عرض المزيد» button fetches the next 50,
// so opening the page costs ~51 reads instead of one read per registered account.
var UTOKEN='', UDOCS=[], UTOTAL=null, UTOK='', ULOADING=false, PAGE=50;
function uTotalCount(token){
 var url='https://firestore.googleapis.com/v1/projects/'+PROJ+'/databases/(default)/documents:runAggregationQuery?key='+KEY;
 var body={structuredAggregationQuery:{structuredQuery:{from:[{collectionId:'authMirror'}]},aggregations:[{alias:'c',count:{}}]}};
 return fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)})
  .then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
  .then(function(j){ try{return Number(j[0].result.aggregateFields.c.integerValue)||0;}catch(e){return null;} });
}
function uPage(){
 if(ULOADING) return Promise.resolve([]);
 ULOADING=true;
 var url='https://firestore.googleapis.com/v1/projects/'+PROJ+'/databases/(default)/documents/authMirror?pageSize='+PAGE+'&key='+KEY+(UTOK?'&pageToken='+encodeURIComponent(UTOK):'');
 return fetch(url,{headers:{Authorization:'Bearer '+UTOKEN}}).then(function(r){
   if(!r.ok) throw new Error('HTTP '+r.status);
   return r.json();
 }).then(function(j){
   var got=(j.documents||[]).map(function(d){return {id:d.name.split('/').pop(),f:uflat(d.fields)};});
   UDOCS=UDOCS.concat(got); UTOK=j.nextPageToken||''; ULOADING=false;
   return got;
 }).catch(function(e){ ULOADING=false; throw e; });
}
function uSort(a,b){
 var x=Date.parse(a.f.createdAt)||0, y=Date.parse(b.f.createdAt)||0;
 return y-x;
}
function uCount(docs){
 var n=document.getElementById('uCount'); if(n) n.textContent=String(docs.length);
 var sub=document.getElementById('uCountSub'); if(sub) sub.textContent='قراءة '+new Date().toISOString().slice(0,16).replace('T',' ')+' UTC';
}
function uMeta(t){var m=document.getElementById('uMeta');if(m)m.textContent=t;}
function uFail(msg){
 uMeta('القراءة من فايربيز فشلت — مفيش أرقام معروضة.');
 var b=document.getElementById('uBody'), c=document.getElementById('uCards');
 var html='<div class="uerr">'+uesc(msg)+'</div>';
 if(b){var tr=document.createElement('tr');var td=document.createElement('td');td.colSpan=6;td.innerHTML=html;tr.appendChild(td);b.appendChild(tr);}
 if(c) c.innerHTML=html;
 var n=document.getElementById('uCount'); if(n) n.textContent='—';
 var sub=document.getElementById('uCountSub'); if(sub) sub.textContent='القراءة فشلت';
}
function uRender(docs){
 docs.sort(uSort);
 var total=(UTOTAL==null?docs.length:UTOTAL);
 uCount({length:total});
 uMeta('القراءة: '+new Date().toISOString().slice(0,16).replace('T',' ')+' UTC · '+total+' حساب مسجّل في مجموعة users.'+(docs.length<total?' — معروض '+docs.length+' منهم':''));
 var more=document.getElementById('uMore');
 if(more){
  if(UTOK){ more.style.display='block'; more.textContent='عرض '+PAGE+' حساب كمان ('+docs.length+' من '+total+')'; more.disabled=false; }
  else { more.style.display='none'; }
 }
 var tb=document.getElementById('uBody');
 if(tb){
  tb.innerHTML=docs.map(function(u,i){
    var f=u.f, name=f.name||f.displayName||'(بدون اسم)';
    return '<tr><td><div class="uwho">'+uavatar(f,name)+'<span><b>'+uesc(name)+'</b><small>'+uesc(f.email||'')+'</small></span></div></td>'+
      '<td>'+uesc(f.role||'—')+'</td>'+
      '<td>'+uesc(uday(f.createdAt)||'—')+'</td>'+
      '<td>'+uesc(uday(f.lastLogin)||'—')+'</td>'+
      '<td>'+uesc(f.country||'—')+'</td>'+
      '<td><button class="ub" type="button" data-ud="ud'+i+'">بياناته</button></td></tr>'+
      '<tr class="ud" id="ud'+i+'"><td colspan="6">'+ufields(f,u.id)+'</td></tr>';
  }).join('');
 }
 var cl=document.getElementById('uCards');
 if(cl){
  cl.innerHTML=docs.map(function(u){
   var f=u.f, name=f.name||f.displayName||'(بدون اسم)';
   return '<div class="ucd"><div class="top">'+uavatar(f,name)+'<div class="nm2"><b>'+uesc(name)+'</b><small>'+uesc(f.email||'')+'</small></div>'+
     '<button class="ub" type="button" data-uc="'+uesc(u.id)+'">بياناته</button></div>'+
     '<div class="kv"><span>'+uesc(f.role||'—')+'</span><span>سجّل: '+uesc(uday(f.createdAt)||'—')+'</span><span>آخر دخول: '+uesc(uday(f.lastLogin)||'—')+'</span></div>'+
     '<div class="ud" id="uc-'+uesc(u.id)+'">'+ufields(f,u.id)+'</div></div>';
  }).join('');
 }
}
document.addEventListener('submit',function(e){
 var frm=e.target&&e.target.closest?e.target.closest('form.ue'):null;
 if(!frm) return;
 e.preventDefault();
 var uid=frm.getAttribute('data-uid');
 var g=function(n){var x=frm.querySelector('[name="'+n+'"]');return x?x.value:'';};
 var perms={};
 SECTIONS.forEach(function(sec){
  var q=function(a){var x=frm.querySelector('[name="p_'+sec[0]+'_'+a+'"]');return !!(x&&x.checked);};
  perms[sec[0]]={add:q('add'),edit:q('edit'),delete:q('delete')};
 });
 var msg=frm.querySelector('.umsg'); if(msg) msg.textContent='بنحفظ…';
 var btn=frm.querySelector('.ubs'); if(btn) btn.disabled=true;
 firebase.auth().currentUser.getIdToken().then(function(t){
  return fetch('/admin/users/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:t,uid:uid,fields:{name:g('name'),phone:g('phone'),whatsapp:g('whatsapp'),country:g('country'),role:g('role'),perms:perms}})});
 }).then(function(r){return r.json();}).then(function(j){
  if(j&&j.ok){ if(msg) msg.textContent='اتحفظ ✓'; setTimeout(function(){location.reload();},800); }
  else { if(msg) msg.textContent=(j&&j.error)||'فشل الحفظ'; if(btn) btn.disabled=false; }
 }).catch(function(err){ if(msg) msg.textContent='فشل: '+err.message; if(btn) btn.disabled=false; });
});
document.addEventListener('click',function(e){
 var t=e.target;
 if(!t||!t.closest) return;
 if(t.closest('#uMore')){
  var mb=t.closest('#uMore'); mb.disabled=true; mb.textContent='بنقرأ…';
  uPage().then(function(){ uRender(UDOCS); }).catch(function(err){
    mb.disabled=false; mb.textContent='عرض '+PAGE+' حساب كمان';
    uMeta('القراءة فشلت: '+err.message);
  });
  return;
 }
 var b=t.closest('[data-ud]');
 if(b){var r=document.getElementById(b.getAttribute('data-ud')); if(r) r.classList.toggle('open'); return;}
 var c=t.closest('[data-uc]');
 if(c){var d=document.getElementById('uc-'+c.getAttribute('data-uc')); if(d) d.classList.toggle('open');}
});
(function(){
 if(typeof firebase==='undefined'){ uFail('مكتبة فايربيز مش محمّلة في الصفحة.'); return; }
 if(!firebase.apps.length) firebase.initializeApp({apiKey:KEY,authDomain:PROJ+'.firebaseapp.com',projectId:PROJ});
 firebase.auth().onAuthStateChanged(function(u){
  if(!u){ uFail('مفيش جلسة فايربيز في المتصفح. اعمل خروج وادخل بجوجل تاني.'); return; }
  u.getIdToken().then(function(t){
    UTOKEN=t;
    return uTotalCount(t).catch(function(){ return null; });
  }).then(function(n){
    UTOTAL=n;
    return uPage();
  }).then(function(){ uRender(UDOCS); })
   .catch(function(err){ uFail(err.message.indexOf('429') >= 0 ? 'قراءة المستخدمين متوقفة مؤقتًا (حصة فايربيز اليومية خلصت) — هتشتغل تلقائيًا بعد تجديد الحصة.' : 'تعذر قراءة مجموعة users: '+err.message); });
 });
})();
`;
const USERS_SDK = SDK + `<script>${USERS_JS}</script>`;

function eduGrades() {
  try {
    const fs = require('fs'), pathMod = require('path');
    const ex = JSON.parse(fs.readFileSync(pathMod.join(process.cwd(), 'server', 'data', 'exams.json'), 'utf8'));
    return ex.grades || [];
  } catch (e) { return []; }
}

// تعليم: the grades, then one page per grade with five sections, then the section itself.
const EDU_SECTIONS = [
  ['lessons', 'الدروس'],
  ['reviews', 'المراجعات'],
  ['books', 'الكتب'],
  ['exams', 'الاختبارات الإلكترونية'],
  ['ratings', 'التقييمات'],
];
const EDU_TERM = { 1: 'الترم الأول', 2: 'الترم الثاني' };
const eduHref = (slug) => '/admin/education/' + slug;
const eduSecHref = (slug, sec) => eduHref(slug) + '/' + sec;
function eduSubjects() {
  try {
    const fs = require('fs'), pathMod = require('path');
    const ex = JSON.parse(fs.readFileSync(pathMod.join(process.cwd(), 'server', 'data', 'exams.json'), 'utf8'));
    return ex.subjects || {};
  } catch (e) { return {}; }
}
function eduBack(href, label) {
  return `<div class="bk"><a href="${href}">← ${esc(label)}</a></div>`;
}

// What one grade really holds inside one section. The exams come from the same data the site
// serves; the other four read their own collection. An empty list means the section has nothing
// yet, and the page says that instead of showing a number.
// The panel reads the same build snapshot the public pages read, so opening it costs no reads.
function eduSnap() {
  try { return require('../server/data/snapshot.json'); } catch (e) { return {}; }
}
async function eduItems(slug, gradeName, sec) {
  const snap = eduSnap();
  if (sec === 'exams') {
    const list = Array.isArray(snap.exams) && snap.exams.length ? snap.exams : fileEdu().exams;
    const subj = eduSubjects();
    return (list || []).filter((e) => String(e.grade || '') === slug).map((e) => ({
      title: (subj[e.subject] && subj[e.subject].name) || e.subject || 'اختبار',
      sub: [EDU_TERM[e.term] || '', e.questions ? e.questions + ' سؤال' : ''].filter(Boolean).join(' · '),
      href: '/exams/' + slug + '/exams/' + e.subject,
    }));
  }
  // Every section but exams reads the snapshot's eduContent: one doc per piece, tagged with its
  // grade and its section, exactly what the add form on the site writes.
  const docs = Array.isArray(snap.eduContent) ? snap.eduContent : [];
  return docs.filter((d) => {
    const g = String(d.grade || '').trim();
    return (g === slug || g === gradeName) && String(d.section || '') === sec;
  }).map((d) => ({
    title: d.title || '(بدون عنوان)',
    sub: String(d.html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90),
    href: '',
  }));
}

// One script for every panel edit form: save, edit and delete all go through /api/item-save.
const ITEM_JS = `
function _imUser(cb){
  try { if (window.firebase && !firebase.apps.length) firebase.initializeApp({apiKey:${JSON.stringify(KEY)}, authDomain:${JSON.stringify(PROJECT + '.firebaseapp.com')}, projectId:${JSON.stringify(PROJECT)}}); } catch (e) {}
  var done = false;
  function fin(u) { if (done) return; done = true; cb(u || null); }
  try { firebase.auth().onAuthStateChanged(function(u){ fin(u); }); } catch (e) { fin(null); }
  setTimeout(function(){ try { fin(firebase.auth().currentUser); } catch (e) { fin(null); } }, 5000);
}
function _imAct(col, id, action, data, msgEl){
  if (msgEl) msgEl.textContent = 'بنتأكد من الجلسة…';
  _imUser(function(u){
  if (!u) { if (msgEl) msgEl.textContent = 'محتاج تسجيل دخول بجوجل في اللوحة'; return; }
  if (msgEl) msgEl.textContent = 'بنحفظ…';
  u.getIdToken().then(function(t){
    return fetch('/api/item-save', {method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({idToken:t, col:col, id:id||'', action:action, data:data||{}})});
  }).then(function(r){ return r.json(); }).then(function(j){
    if (j && j.ok) { if (msgEl) msgEl.textContent = j.refresh === 'queued' ? 'اتحفظ ✓ وبنتحدث الموقع' : 'اتحفظ ✓ (هيظهر مع أول نشر)'; setTimeout(function(){location.reload()}, 900); }
    else if (msgEl) msgEl.textContent = (j && j.error) || 'فشل';
  }).catch(function(e){ if (msgEl) msgEl.textContent = 'فشل: ' + e.message; });
  });
}
document.addEventListener('submit', function(e){
  var f = e.target.closest('form.itm'); if (!f) return;
  e.preventDefault();
  var col = f.getAttribute('data-col'), id = f.getAttribute('data-id') || '', data = {};
  Array.prototype.forEach.call(f.querySelectorAll('[name]'), function(el){
    var k = el.getAttribute('name');
    if (el.type === 'checkbox') data[k] = el.checked;
    else if (el.type === 'number') data[k] = Number(el.value) || 0;
    else data[k] = el.value;
  });
  var codeEl = f.querySelector('[name=code]');
  if (codeEl) {
    var code = codeEl.value, msg = f.querySelector('.im');
    if (msg) msg.textContent = 'بنرفع الكود…';
    _imUser(function(u){
      if (!u) { if (msg) msg.textContent = 'محتاج تسجيل دخول بجوجل في اللوحة'; return; }
      var finish = function(url){
        var payload = url ? {codeUrl: url} : {code: code};
        _imAct(col, id, id ? 'edit' : 'add', payload, msg);
      };
      try {
        if (!firebase.storage) { finish(''); return; }
        var ref = firebase.storage().ref('play/' + col + '/' + id + '.html');
        ref.putString(code, 'raw', {contentType: 'text/html; charset=utf-8'})
          .then(function(snap){ return snap.ref.getDownloadURL(); })
          .then(function(url){ finish(url); })
          .catch(function(){ finish(''); });
      } catch (e) { finish(''); }
    });
    return;
  }
  var steps = f.querySelector('[name=steps]'), tips = f.querySelector('[name=tips]'), ch = f.querySelector('[name=chapters]');
  if (steps || tips || ch) {
    var art = { title: (f.querySelector('[name=atitle]')||{}).value || '', lead: (f.querySelector('[name=alead]')||{}).value || '' };
    art.steps = String((steps||{}).value || '').split('\\n').map(function(l){ var p = l.split('|'); return p.length > 1 ? [p[0].trim(), p.slice(1).join('|').trim()] : null; }).filter(Boolean);
    art.tips = String((tips||{}).value || '').split('\\n').map(function(l){ return l.trim(); }).filter(Boolean);
    data.article = art;
    var chapters = String((ch||{}).value || '').split('\\n').map(function(l){ var p = l.split('|'); return p.length > 1 ? [p[0].trim(), Number(p[1]) || 0] : null; }).filter(Boolean);
    data.chapters = chapters;
    delete data.steps; delete data.tips; delete data.chapters; delete data.atitle; delete data.alead;
  }
  _imAct(col, id, id ? 'edit' : 'add', data, f.querySelector('.im'));
});
document.addEventListener('toggle', function(e){
  var det = e.target;
  if (!det || !det.open || !det.querySelector) return;
  var ta = det.querySelector('textarea[data-body]');
  if (!ta || ta.value || ta.getAttribute('data-loaded')) return;
  var id = ta.getAttribute('data-body');
  ta.setAttribute('data-loaded', '1');
  ta.value = 'بنحمّل النص…';
  fetch('/admin/articles/body?id=' + encodeURIComponent(id)).then(function(r){ return r.json(); })
    .then(function(j){ ta.value = (j && j.content) || ''; })
    .catch(function(){ ta.value = ''; ta.setAttribute('data-loaded', ''); });
}, true);
document.addEventListener('click', function(e){
  var d = e.target.closest('[data-del]');
  if (!d) return;
  if (!confirm('متأكد من الحذف؟')) return;
  _imAct(d.getAttribute('data-del'), d.getAttribute('data-id'), 'delete', {}, d.parentNode.querySelector('.im'));
});
`;

function educationPage(host, who) {
  const grades = eduGrades();
  const inner = `<div class="cd">
    <h2>${SI.edu} تعليم</h2>
    <div class="grd">${grades.map((g) => `<a class="gcard" href="${eduHref(g.slug)}">${esc(g.name)}</a>`).join('') || '<div class="note">مفيش صفوف مسجّلة.</div>'}</div>
  </div>`;
  return adminDoc({ title: 'تعليم · لوحة التحكم', email: '', css: PANEL_CSS, body: shell('تعليم', inner) });
}

// One grade: its name and the five sections, nothing else.
function eduGradePage(host, slug) {
  const g = eduGrades().find((x) => x.slug === slug);
  if (!g) return null;
  const inner = `<div class="cd">
    ${eduBack('/admin/education', 'تعليم')}
    <h2>${SI.edu} ${esc(g.name)}</h2>
    <div class="sect">${EDU_SECTIONS.map(([k, l]) => `<a class="sbtn" href="${eduSecHref(slug, k)}"><span>${esc(l)}</span><span class="sba">←</span></a>`).join('')}</div>
  </div>`;
  return adminDoc({ title: g.name + ' · تعليم · لوحة التحكم', email: '', css: PANEL_CSS, body: shell('تعليم', inner) });
}

// One section of one grade: what is in it, or a clean empty state.
// The panel's own exam editor: every field of an exam, the article text included.
function examForm(e, slug) {
  const a = e.article || {};
  const steps = (a.steps || []).map((p) => p[0] + ' | ' + (p[1] || '')).join('\n');
  const tips = (a.tips || []).join('\n');
  const chapters = (e.chapters || []).map((p) => p[0] + ' | ' + (p[1] || '')).join('\n');
  const subj = eduSubjects();
  const opts = Object.keys(subj).map((k) => `<option value="${k}"${e.subject === k ? ' selected' : ''}>${esc(subj[k].name)}</option>`).join('');
  const gopts = eduGrades().map((g) => `<option value="${g.slug}"${(e.grade || slug) === g.slug ? ' selected' : ''}>${esc(g.name)}</option>`).join('');
  return `<form class="itm edf" data-col="exams" data-id="${esc(e._id || '')}">
    <label>الصف<select name="grade">${gopts}</select></label>
    <label>المادة<select name="subject">${opts}</select></label>
    <label>الترم<input type="number" name="term" value="${Number(e.term) || 1}" min="1" max="3"></label>
    <label>عدد الأسئلة في البنك<input type="number" name="questions" value="${Number(e.questions) || 0}"></label>
    <label>مدة الاختبار (دقيقة)<input type="number" name="minutes" value="${Number(e.minutes) || 0}"></label>
    <label>أسئلة كل محاولة<input type="number" name="perAttempt" value="${Number(e.perAttempt) || 0}"></label>
    <label>الكتاب<input name="book" value="${esc(e.book || '')}"></label>
    <label>ملف الأسئلة/المشغّل<input name="file" value="${esc(e.file || '')}" placeholder="english-p3-term1"></label>
    <label class="wide">عنوان المقال<input name="atitle" value="${esc(a.title || '')}"></label>
    <label class="wide">مقدمة المقال<textarea name="alead">${esc(a.lead || '')}</textarea></label>
    <label class="wide">خطوات الحل (كل سطر: العنوان | الشرح)<textarea name="steps">${esc(steps)}</textarea></label>
    <label class="wide">نصايح (كل سطر نصيحة)<textarea name="tips">${esc(tips)}</textarea></label>
    <label class="wide">الفصول (كل سطر: الاسم | عدد الأسئلة)<textarea name="chapters">${esc(chapters)}</textarea></label>
    <div class="row"><button class="btn3 cy" type="submit">حفظ</button>
      <button class="btn3 rd" type="button" data-del="exams" data-id="${esc(e._id || '')}">حذف</button>
      <span class="im"></span></div>
  </form>`;
}

function examBlock(e, slug) {
  const live = examFileExists(e.file, e.hasFile);
  return `<details class="ed"><summary><span>${esc(e.subject ? ((eduSubjects()[e.subject] || {}).name || e.subject) : 'اختبار')} · ${esc((e.article || {}).title || 'بدون عنوان')} ${live ? '' : '<span class="stt">قيد الإعداد — مش ظاهر على الموقع</span>'}</span><i>تعديل</i></summary>${examForm(e, slug)}</details>`;
}

async function eduSectionPage(host, slug, sec) {
  const g = eduGrades().find((x) => x.slug === slug);
  const s = EDU_SECTIONS.find(([k]) => k === sec);
  if (!g || !s) return null;
  const snap = eduSnap();
  let body = '';
  if (sec === 'exams') {
    const all = (Array.isArray(snap.exams) && snap.exams.length ? snap.exams : fileEdu().exams) || [];
    const mine = all.filter((e) => String(e.grade || '') === slug);
    const blank = { grade: slug, term: 1, questions: 0, minutes: 0, perAttempt: 0, article: { title: '', lead: '', steps: [], tips: [] }, chapters: [] };
    body = `${mine.map((e) => examBlock(e, slug)).join('') || '<div class="note">مفيش اختبارات للصف ده.</div>'}
      <details class="ed"><summary><span>+ إضافة اختبار جديد</span><i>فتح</i></summary>${examForm(blank, slug)}</details>`;
  } else {
    const items = await eduItems(slug, g.name, sec);
    const docs = (Array.isArray(snap.eduContent) ? snap.eduContent : []).filter((d) => String(d.grade || '') === slug && String(d.section || '') === sec);
    body = docs.length
      ? docs.map((d) => `<details class="ed"><summary><span>${esc(d.title || 'بدون عنوان')}</span><i>تعديل</i></summary>
          <form class="itm edf" data-col="eduContent" data-id="${esc(d._id || '')}">
            <label class="wide">العنوان<input name="title" value="${esc(d.title || '')}"></label>
            <label class="wide">كود HTML<textarea name="html" style="min-height:200px;direction:ltr;text-align:left">${esc(d.html || '')}</textarea></label>
            <input type="hidden" name="grade" value="${slug}"><input type="hidden" name="section" value="${sec}">
            <div class="row"><button class="btn3 cy" type="submit">حفظ</button>
              <button class="btn3 rd" type="button" data-del="eduContent" data-id="${esc(d._id || '')}">حذف</button>
              <span class="im"></span></div>
          </form></details>`).join('')
      : `<div class="note">${items.length ? '' : 'مفيش محتوى بعد.'}</div>`;
    body += `<div class="bk" style="margin-top:12px"><a href="/exams/${slug}/${sec}/add" target="_blank" rel="noopener">+ إضافة قطعة جديدة (بكود HTML)</a></div>`;
  }
  const inner = `<div class="cd">
    ${eduBack(eduHref(slug), g.name)}
    <h2>${SI.edu} ${esc(g.name)} · ${esc(s[1])}</h2>
    ${body}
  </div>`;
  return adminDoc({ title: g.name + ' · ' + s[1] + ' · لوحة التحكم', email: '', css: PANEL_CSS, body: shell('تعليم', inner), scripts: SDK + `<script>${ITEM_JS}</script>` });
}

// Does this exam have its player/bank files in the repo? A new exam without files stays in the
// panel as «قيد الإعداد» and is never shown on the site.
function examFileExists(file, hasFile) {
  if (typeof hasFile === 'boolean') return hasFile;
  return !!file;
}

// The code editor: the tool's or game's own HTML/JS, edited here and stored with its document.
async function codePage(kind, id, host, who) {
  // The editor always shows the live document, read straight from Firestore: one read each time an
  // admin opens it, so the panel is never behind a stale snapshot.
  const snap = eduSnap();
  const fallback = filePlay();
  const list = Array.isArray(snap[kind]) && snap[kind].length ? snap[kind] : (fallback[kind] || []);
  let it = list.find((x) => String(x._id || x.id || '') === id);
  if (!it) return null;
  try {
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/${kind}/${encodeURIComponent(id)}?key=${KEY}`);
    if (r.ok) {
      const j = await r.json();
      const f = j.fields || {};
      const get = (k) => (f[k] && (f[k].stringValue !== undefined ? f[k].stringValue : (f[k].booleanValue !== undefined ? f[k].booleanValue : undefined)));
      it = Object.assign({}, it, { code: get('code') || it.code || '', codeUrl: get('codeUrl') || it.codeUrl || '' });
    }
  } catch (e) { /* keep the snapshot copy */ }
  const isGame = kind === 'games';
  const name = (isGame ? it.name : it.title) || id;
  const code = it.code || '';
  const inner = `<div class="cd">
    <div class="bk"><a href="/admin/${kind}">← ${isGame ? 'الألعاب' : 'الأدوات'}</a></div>
    <h2>${isGame ? SI.game : SI.tool} كود ${esc(name)}</h2>
    <div class="note">${it.codeUrl ? 'الكود محفوظ على Firebase Storage: <a href="' + esc(it.codeUrl) + '" target="_blank" rel="noopener">اللينك</a>. أي حفظ هنا بيرفع نسخة جديدة ويظهر على الموقع بعد تحديث السنابشوت.' : (code ? 'ده الكود المحفوظ في فايربيز. الحفظ بيرفعه على Firebase Storage ويظهر على الموقع بعد تحديث السنابشوت.' : 'مفيش كود محفوظ لسه — الملف الحالي في الريبو. الصق الكود هنا واحفظه عشان يبقى قابل للتعديل من اللوحة.')}</div>
    <form class="itm edf" data-col="${kind}" data-id="${esc(id)}">
      <label class="wide">كود ${isGame ? 'اللعبة' : 'الأداة'} (HTML / JS / CSS)
        <textarea name="code" style="min-height:420px;direction:ltr;text-align:left;font-family:ui-monospace,Menlo,monospace;font-size:12.5px">${esc(code)}</textarea>
      </label>
      <div class="row"><button class="btn3 cy" type="submit">حفظ الكود</button><span class="im"></span></div>
    </form>
    ${isGame ? '' : `<div class="bk"><a href="/tools/${esc(it.file || '')}" target="_blank" rel="noopener">افتح الأداة الحالية</a></div>`}
  </div>`;
  return adminDoc({ title: 'كود ' + name + ' · لوحة التحكم', email: '', css: PANEL_CSS, body: shell(isGame ? 'الألعاب' : 'الأدوات', inner), scripts: SDK + `<script>${ITEM_JS}</script>` });
}

// الوكلاء: the six main departments Islam laid out and their sub-departments. Nothing is assigned
// and no agent is created here; a sub-department has no status yet, so it says so instead of a number.
// Photo of each agent, matched on the first name. The files are 400px WebP copies under web/agents/.
const AGENT_IMG = {
  'كريم': 'kareem', 'بلال': 'belal', 'مصطفى': 'mostafa', 'عمرو': 'amr', 'محمود': 'mahmoud', 'سارة': 'sara',
  'مدحت': 'medhat', 'هشام': 'hesham', 'زياد': 'ziad', 'عمر': 'omar', 'ياسين': 'yassin',
  'طه': 'taha', 'أحمد': 'ahmed', 'مينا': 'mina', 'طارق': 'tarek', 'رامي': 'ramy',
  'سامح': 'sameh', 'حسام': 'hossam', 'يوسف': 'youssef', 'خالد': 'khaled', 'إبراهيم': 'ibrahim',
  'فادي': 'fady', 'هدى': 'hoda', 'دينا': 'dina', 'نور': 'nour', 'ليلى': 'laila', 'مريم': 'maryam',
  'لؤي': 'loay',
};
const DEPT_COLORS = {
  social: '#0284C7', freelance: '#D97706', site: '#0D9488', odk: '#7C3AED',
  edu: '#16A34A', content: '#DB2777', it: '#4F46E5',
};
const AGENT_TREE = [
  ['social', 'السوشيال', [['يوتيوب', 'كريم'], ['فيسبوك', 'بلال'], ['تليجرام', 'عمرو']]],
  ['freelance', 'الفريلانسر', [['كفيل', 'محمود'], ['مستقل', 'مدحت'], ['أمازون', 'هشام'], ['الهكر', 'زياد']]],
  ['site', 'الموقع', [['المقالات', 'سارة'], ['البرمجة', 'عمر'], ['SEO', 'ياسين']]],
  ['edu', 'التعليم', [['العربي', 'هدى'], ['الإنجليزي', 'دينا'], ['الرياضيات', 'طارق'], ['العلوم', 'نور'], ['الدراسات', 'رامي']]],
  ['content', 'منشئ المحتوى', [['الكورسات', 'ليلى'], ['البودكاست', 'سامح'], ['خطط الكورسات', 'لؤي'], ['البرامج التعليمية', 'حسام'], ['القصص', 'مريم'], ['الأفلام', 'يوسف']]],
  ['it', 'IT & Informatics', [['تطبيقات', 'خالد'], ['مواقع', 'إبراهيم'], ['برامج', 'فادي']]],
];

function agentsPage() {
  const card = (label, value, sub, color, bg, ic) => `<div class="k4c"><div class="k4i" style="background:${bg};color:${color}">${ic}</div>
    <b>${value}</b><span>${esc(label)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  const blocks = AGENT_TREE.map(([id, name, subs]) => `<details class="dblk" style="--c:${DEPT_COLORS[id] || '#0284C7'}">
      <summary class="dbh"><span class="dbi">${esc(name.slice(0, 1))}</span><span class="dbt">${esc(name)}</span><i>0</i><span class="cv">⌄</span></summary>
      ${subs.map(([sub, person]) => {
        const slug = AGENT_IMG[person] || '';
        const locked = LOCKED_SLUGS.has(slug);
        const inner = `<span class="aav" style="background:${(DEPT_COLORS[id] || '#0284C7')}1F;color:${DEPT_COLORS[id] || '#0284C7'}">${slug && !AGENT_NO_PHOTO.has(slug) ? `<img src="/agents/${slug}.webp" alt="" loading="lazy" width="34" height="34">` : esc(String(person || '؟').slice(0, 1))}</span>
        <span class="anm"><b>${esc(person || '')}</b><i>${esc(sub)}${locked ? ' · مقفول' : ''}</i></span>
        <span class="abar"><i style="width:0%"></i></span>
        <span class="cv" style="font-size:11px">${locked ? '🔒' : '‹'}</span>`;
        return locked
          ? `<span class="arow" title="الكارت مقفول" style="opacity:.5;cursor:not-allowed">${inner}</span>`
          : `<a class="arow" href="/admin/a/${slug}">${inner}</a>`;
      }).join('')}
    </details>`).join('');
  const inner = `<div class="cd">
    <div class="abn"><div><h2 style="margin:0">إدارة الوكلاء</h2>
      <p class="note" style="margin:6px 0 0">الأقسام الرئيسية والأقسام الفرعية — المنظر والهيكل بس، من غير تعيين وكلاء ولا بيانات.</p></div></div>
    <div class="k4">
      ${card('إجمالي الوكلاء', '0', '', '#0284C7', '#E0F2FE', SI.users)}
      ${card('وكلاء نشطين', '0', '', '#059669', '#E9F9EE', SI.users)}
      ${card('مهام قيد التنفيذ', '0', '', '#7C3AED', '#F3E8FF', SI.doc)}
      ${card('تحتاج مراجعة', '0', '', '#D97706', '#FEF3C7', SI.doc)}
    </div>
    <div class="dgrid">${blocks}</div>
    <div class="cd" style="margin-top:12px">
      <div class="abn"><div><h2 style="margin:0">وكلاء آسر</h2>
        <p class="note" style="margin:6px 0 0">أحد عشر وكيل — هكر · التعليم · الكورسات · البرامج التعليمية · البرمجة — لكل واحد كارت الحالة وكارت المشاكل، وآسر هو اللي بيكتب فيهم.</p></div></div>
      <div>${ASER_AGENTS.map(([id, dept]) => `<a class="arow" href="/admin/a/${id}"><span class="aav" style="background:#0284C71F;color:#0284C7"><img src="/agents/${id}.webp" alt="" loading="lazy" width="34" height="34" onerror="this.style.display='none'"></span>
        <span class="anm"><b>${esc((agentPages()[id] || {}).name || id)}</b><i>${esc(dept)}</i></span>
        <span class="cv" style="font-size:11px">‹</span></a>`).join('')}</div>
    </div>
  </div>`;
  return adminDoc({ title: 'الوكلاء · لوحة التحكم', email: '', css: PANEL_CSS, body: shell('الوكلاء', inner) });
}

// Articles and courses: the same list + edit + delete + add, read from the snapshot.
// Only what the site actually serves is listed and counted: the same rules the public pages use.
// A course counts as on the site only when it has at least one live lesson with a video, exactly
// like /courses decides it.
function siteLive(x, kind) {
  if (!x) return false;
  if (x.isPublished === false) return false;
  if (String(x.status || '') === 'مسودة') return false;
  if (x.scheduledPublishDate && new Date(x.scheduledPublishDate) > new Date()) return false;
  if (kind === 'courses') {
    const hasVideo = (l) => String(l && (l.youtubeUrl || l.videoUrl) || '').trim().length > 0;
    return (x.lessons || []).some((l) => l && l.id && siteLive(l) && hasVideo(l));
  }
  return true;
}

function contentPage(kind, host, who) {
  const snap = eduSnap();
  const isArt = kind === 'articles';
  const list = (Array.isArray(snap[kind]) ? snap[kind] : []).filter((x) => siteLive(x, kind)).slice()
    .sort((a, b) => String(b.createdAt || b.updatedAt || '').localeCompare(String(a.createdAt || a.updatedAt || '')));
  const form = (it) => {
    const id = it._id || '';
    return `<form class="itm edf" data-col="${kind}" data-id="${esc(id)}">
      <label class="wide">العنوان<input name="title" value="${esc(it.title || '')}"></label>
      <label>التصنيف<input name="category" value="${esc(it.category || '')}"></label>
      ${isArt
        ? `<label>الرابط الصورة<input name="image" value="${esc(it.image || it.imageUrl || '')}"></label>
           <label>منشور؟<input type="checkbox" name="isPublished"${it.isPublished !== false ? ' checked' : ''} style="width:auto"></label>`
        : `<label>الاسم بالإنجليزي<input name="titleEn" value="${esc(it.titleEn || '')}"></label>
           <label>الشارة<input name="badge" value="${esc(it.badge || '')}"></label>
           <label>المدة<input name="duration" value="${esc(it.duration || '')}"></label>
           <label>الصورة<input name="image" value="${esc(it.image || '')}"></label>
           <label>منشور؟<input type="checkbox" name="isPublished"${it.isPublished !== false ? ' checked' : ''} style="width:auto"></label>`}
      <label class="wide">${isArt ? 'النص / HTML' : 'الوصف'}<textarea name="${isArt ? 'content' : 'desc'}" data-body="${isArt && id ? esc(id) : ''}" style="min-height:160px">${esc(isArt ? '' : (it.desc || ''))}</textarea></label>
      <div class="row"><button class="btn3 cy" type="submit">حفظ</button>
        ${id ? `<button class="btn3 rd" type="button" data-del="${kind}" data-id="${esc(id)}">حذف</button>` : ''}
        <span class="im"></span></div>
    </form>`;
  };
  const rows = list.map((it) => `<details class="ed"><summary><span>${esc(it.title || it._id || '')}${it.category ? ' · ' + esc(it.category) : ''}</span><i>تعديل</i></summary>${form(it)}</details>`).join('');
  const blank = isArt ? { title: '', category: '', image: '', isPublished: true, content: '' } : { title: '', titleEn: '', category: '', badge: '', duration: '', image: '', isPublished: true, desc: '' };
  const inner = `<div class="cd">
    <h2>${isArt ? SI.doc + ' المقالات' : SI.course + ' الكورسات'}</h2>
    <div class="note">${list.length} ${isArt ? 'مقال' : 'كورس'} منشور على الموقع — التعديل والحذف والإضافة من هنا، والظهور على الموقع بعد تحديث السنابشوت. غير المنشور مش بيتعرض هنا عشان ميبقاش فيه عدد مش موجود على الموقع.</div>
    <details class="ed"><summary><span>+ إضافة ${isArt ? 'مقال' : 'كورس'} جديد</span><i>فتح</i></summary>${form(blank)}</details>
    ${rows || '<div class="note">مفيش حاجة مسجّلة.</div>'}
  </div>`;
  return adminDoc({ title: (isArt ? 'المقالات' : 'الكورسات') + ' · لوحة التحكم', email: '', css: PANEL_CSS, body: shell(isArt ? 'المقالات' : 'الكورسات', inner), scripts: SDK + `<script>${ITEM_JS}</script>` });
}

// Games and tools: the panel lists what the site serves, with edit, delete and add.
function itemsPage(kind, host, who) {
  const snap = eduSnap();
  const fallback = filePlay();
  const list = (Array.isArray(snap[kind]) && snap[kind].length ? snap[kind] : (fallback[kind] || []))
    .slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  const isGame = kind === 'games';
  const form = (it) => {
    const id = it._id || '';
    return `<form class="itm edf" data-col="${kind}" data-id="${esc(id)}">
      <label>${isGame ? 'الاسم' : 'العنوان'}<input name="${isGame ? 'name' : 'title'}" value="${esc((isGame ? it.name : it.title) || '')}"></label>
      <label>التصنيف<input name="cat" value="${esc(it.cat || '')}"></label>
      ${isGame
        ? `<label class="wide">وصف قصير<input name="sub" value="${esc(it.sub || '')}"></label>
           <label class="wide">الرابط<input name="url" value="${esc(it.url || '')}" placeholder="/games/xxx.html"></label>
           <label>جديد؟<input type="checkbox" name="isNew"${it.isNew ? ' checked' : ''} style="width:auto"></label>
           <label>الترتيب<input type="number" name="order" value="${Number(it.order) || 0}"></label>`
        : `<label class="wide">الوصف<textarea name="desc">${esc(it.desc || '')}</textarea></label>
           <label>ملف الأداة<input name="file" value="${esc(it.file || '')}" placeholder="codeai-xxx.html"></label>
           <label>اللون<input name="color" value="${esc(it.color || '')}" placeholder="#EF4444"></label>
           <label>الترتيب<input type="number" name="order" value="${Number(it.order) || 0}"></label>`}
      <div class="row"><button class="btn3 cy" type="submit">حفظ</button>
        ${id ? `<button class="btn3 rd" type="button" data-del="${kind}" data-id="${esc(id)}">حذف</button>` : ''}
        <span class="im"></span></div>
    </form>`;
  };
  const rows = list.map((it) => `<details class="ed"><summary><span>${esc((isGame ? it.name : it.title) || it._id || '')}${it.cat ? ' · ' + esc(it.cat) : ''}</span><i>تعديل</i></summary>${form(it)}
    <div class="bk" style="padding:0 14px 14px"><a href="/admin/${kind}/${encodeURIComponent(it._id || it.id || '')}">تحرير كود ${isGame ? 'اللعبة' : 'الأداة'} ←</a></div></details>`).join('');
  const blank = isGame ? { name: '', cat: '', sub: '', url: '', isNew: false, order: list.length } : { title: '', cat: '', desc: '', file: '', color: '', order: list.length };
  const inner = `<div class="cd">
    <h2>${isGame ? SI.game + ' الألعاب' : SI.tool + ' الأدوات'}</h2>
    <div class="note">${list.length} ${isGame ? 'لعبة' : 'أداة'} — كل واحدة بتتعدل وتتحذف من هنا، وأي تغيير بيظهر على الموقع بعد تحديث السنابشوت.</div>
    <details class="ed"><summary><span>+ إضافة ${isGame ? 'لعبة' : 'أداة'} جديدة</span><i>فتح</i></summary>${form(blank)}</details>
    ${rows || '<div class="note">مفيش حاجة مسجّلة.</div>'}
  </div>`;
  return adminDoc({ title: (isGame ? 'الألعاب' : 'الأدوات') + ' · لوحة التحكم', email: '', css: PANEL_CSS, body: shell(isGame ? 'الألعاب' : 'الأدوات', inner), scripts: SDK + `<script>${ITEM_JS}</script>` });
}

function usersPage(host, who) {
  const inner = `<div class="cd">
    <h2>${SI.users} كل الحسابات <span id="uCount" style="font-size:13px;font-weight:900;color:#0284C7">—</span> <small id="uCountSub" style="font-size:11px;color:#64748B"></small></h2>
    <div class="note" id="uMeta">بنقرأ قايمة المستخدمين من فايربيز بجلسة الأدمن…</div>
    <button id="uMore" type="button" style="display:none;margin:12px auto 0;border:0;border-radius:12px;padding:11px 16px;font-family:inherit;font-size:13px;font-weight:900;color:#fff;background:#0284C7;cursor:pointer">عرض المزيد</button>
    <div class="utw"><table class="utbl"><thead><tr>
      <th>المستخدم</th><th>الصلاحية</th><th>التسجيل</th><th>آخر دخول</th><th>الدولة</th><th></th>
    </tr></thead><tbody id="uBody"></tbody></table></div>
    <div class="ulist" id="uCards"></div>
  </div>`;
  return adminDoc({ title: 'المستخدمون · لوحة التحكم', email: '', css: PANEL_CSS, body: shell('المستخدمون', inner), scripts: USERS_SDK });
}

async function homePage(host, who, variant, days, vrange) {
  const [articles, courses] = await Promise.all([
    list('articles', ['title', 'status', 'isPublished', 'updatedAt', 'createdAt'], { live: true }).catch(() => []),
    list('courses', ['title', 'isPublished', 'isHidden', 'hidden', 'lessons'], { live: true }).catch(() => []),
  ]);
  const play = await playData();
  const edu = await eduData();

  const pub = articles.filter((a) => a.isPublished !== false && a.status !== 'مسودة');
  const drafts = articles.length - pub.length;
  // Exactly what the site's course list shows (see api/read.js): not hidden, not in the hidden-id
  // list, and at least one published lesson. Four of the five course documents fail this today.
  const HIDDEN_COURSES = new Set(['03_scratch', '08_roblox_lua', '06_ai_agents']);
  const visCourses = courses
    .filter((c) => !(c.isHidden === true || c.hidden === true || c.isPublished === false))
    .filter((c) => !HIDDEN_COURSES.has(c._id))
    .filter((c) => (c.lessons || []).some((l) => l && l.id && l.isPublished !== false && l.status !== 'مسودة'));
  const examsWithFile = edu.exams.filter((e) => e.file);
  const ready = pub.length + visCourses.length + examsWithFile.length;
  const total = articles.length + courses.length + edu.exams.length;
  const pct = total ? Math.round((ready / total) * 100) : 0;

  const span = [7, 30, 90].indexOf(Number(days)) >= 0 ? Number(days) : 30;
  const now = Date.now();
  const buckets = new Array(span).fill(0);
  const stamps = articles.map((a) => Date.parse(a.createdAt || a.updatedAt)).filter(Boolean);
  stamps.forEach((t) => {
    const idx = span - 1 - Math.floor((now - t) / 86400000);
    if (idx >= 0 && idx < span) buckets[idx] += 1;
  });
  const inSpan = buckets.reduce((a, b) => a + b, 0);

  // Names only: he asked for the six cards to carry no numbers at all.
  const stat = (ic, color, bg, l, href) => {
    const inner = `<div class="ic" style="background:${bg};color:${color}">${ic}</div><div class="l">${esc(l)}</div>`;
    const attrs = `class="st stn" style="--wash:${bg}"`;
    return href ? `<a ${attrs} href="${href}">${inner}</a>` : `<div ${attrs}>${inner}</div>`;
  };

  const statCards = [
    stat(SI.edu, '#16A34A', '#E9F9EE', 'تعليم', '/admin/education'),
    stat(SI.users, '#0EA5E9', '#E0F2FE', 'الوكلاء', '/admin/agents'),
    stat(SI.game, '#EA580C', '#FFF1E7', 'الألعاب', '/admin/games'),
    stat(SI.tool, '#7C3AED', '#F2EBFE', 'الأدوات', '/admin/tools'),
    stat(SI.users, '#B45309', '#FEF3C7', 'المستخدمون', '/admin/users'),
    stat(SI.doc, '#0284C7', '#EAF6FE', 'المقالات', '/admin/articles'),
    stat(SI.course, '#0D9488', '#E7F8F5', 'الكورسات', '/admin/courses'),
  ].join('');

  const feed = articles.slice().sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))).slice(0, 4).map((a) => {
    const live = a.isPublished !== false && a.status !== 'مسودة';
    return `<div class="it"><div class="ic">${SI.doc}</div><div><b>${esc(a.title || '(بدون عنوان)')}</b>
    <small>${live ? 'منشور' : 'مسودة'} · ${esc(relTime(a.updatedAt || a.createdAt))}</small></div></div>`;
  }).join('');

  const rows = [
    ['المقالات', pub.length, articles.length],
    ['الكورسات', visCourses.length, visCourses.length],
    ['الألعاب', play.games.length, play.games.length],
    ['الأدوات', play.tools.length, play.tools.length],
    ['تعليم', edu.exams.length, edu.exams.length],
  ].map(([l, n, mx]) => {
    const w = mx ? Math.round((n / mx) * 100) : 0;
    return `<tr><td>${esc(l)}</td><td style="width:34%"><div class="bar"><i style="width:${w}%"></i></div></td>
    <td style="width:34px;text-align:center">${n}</td><td style="width:64px"><span class="chip g">نشط</span></td></tr>`;
  }).join('');

  const pb = (l, v) => `<div class="pb"><div class="rw"><span>${esc(l)}</span><span>${v}%</span></div><div class="tr"><div class="fl" style="width:${v}%"></div></div></div>`;
  // Visits: one counter per Cairo day in Firestore, written by /api/track on every page load.
  const visitDocs = await FSTORE.list('visits');
  const VR = { 1: 'آخر ٢٤ ساعة', 7: 'آخر ٧ أيام', 30: 'آخر ٣٠ يوم', 365: 'آخر سنة' };
  const vdays = VR[Number(vrange)] ? Number(vrange) : 7;
  const GA = require('./_lib/ga');
  const gaRange = vdays === 1 ? 'yesterday' : vdays === 7 ? '7daysAgo' : vdays === 30 ? '30daysAgo' : '365daysAgo';
  const ga = await GA.report(gaRange).catch(() => ({ ok: false, error: 'x' }));
  const dayKey = (d) => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(d); } catch (e) { return d.toISOString().slice(0, 10); } };
  const vToday = dayKey(new Date());
  const vSum = (n) => {
    const out = { total: 0, members: 0, guests: 0, days: 0 };
    const from = new Date(Date.now() - (n - 1) * 86400000);
    const fromKey = dayKey(from);
    visitDocs.forEach((v) => {
      if (!v._id || v._id < fromKey || v._id > vToday) return;
      out.total += Number(v.total) || 0;
      out.members += Number(v.members) || 0;
      out.guests += Number(v.guests) || 0;
      out.days += 1;
    });
    return out;
  };
  const v1 = vSum(1), v7 = vSum(7), v30 = vSum(30), vAll = vSum(3650);
  const vSel = vSum(vdays);
  const vDays = visitDocs.map((x) => String(x._id || '')).filter(Boolean).sort();
  const vStart = vDays.length ? `${vDays[0]} (أول يوم فيه بيانات)` : 'لسه مفيش بيانات';
  const pctOf = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const n = (x) => Number(x || 0).toLocaleString('en-US');
  const vline = (label, v) => `<div class="vrow"><span>${esc(label)}</span><b>${n(v.total)}</b>
    <span class="vmini">أعضاء ${n(v.members)} · زوار ${n(v.guests)}</span></div>`;
  const tally = (field) => {
    const out = {};
    visitDocs.forEach((v) => { const m = v[field] || {}; for (const k in m) out[k] = (out[k] || 0) + (Number(m[k]) || 0); });
    return out;
  };
  const countries = tally('countries');
  const topCountries = Object.keys(countries).sort((a, b) => countries[b] - countries[a]).slice(0, 6);
  const LBL = {
    devices: { phone: 'موبايل', tablet: 'تابلت', desktop: 'كمبيوتر' },
    os: { android: 'أندرويد', ios: 'iOS', windows: 'ويندوز', macos: 'ماك', linux: 'لينكس', other: 'غير معروف' },
    browsers: { chrome: 'كروم', safari: 'سفاري', firefox: 'فايرفوكس', edge: 'إيدج', opera: 'أوبرا', other: 'غير معروف' },
  };
  const chipRow = (title, field) => {
    const t = tally(field);
    const keys = Object.keys(t).sort((a, b) => t[b] - t[a]);
    if (!keys.length) return '';
    return `<div class="vgrp"><span class="vgt">${esc(title)}</span>${keys.map((k) => `<span class="vcc"><i>${esc((LBL[field] && LBL[field][k]) || k)}</i>${n(t[k])}</span>`).join('')}</div>`;
  };
  const vTabs = [1, 7, 30, 365].map((d) => `<a class="${vdays === d ? 'on' : ''}" href="/admin?v=${d}">${VR[d]}</a>`).join('');
  // The chart follows the chosen range: a single day has no bars, a year is summed per month,
  // everything else is one bar per day. No range ever draws hundreds of hairlines.
  const visitBars = (() => {
    if (vdays === 1) return '';
    let out = [];
    if (vdays === 365) {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
        out.push({ k: dayKey(d).slice(0, 7), v: 0 });
      }
      visitDocs.forEach((x) => {
        const m = out.find((o) => o.k === String(x._id || '').slice(0, 7));
        if (m) m.v += Number(x.total) || 0;
      });
    } else {
      for (let i = vdays - 1; i >= 0; i--) {
        const k = dayKey(new Date(Date.now() - i * 86400000));
        const d = visitDocs.find((x) => x._id === k);
        out.push({ k, v: d ? Number(d.total) || 0 : 0 });
      }
    }
    if (!out.some((o) => o.v > 0)) return '<div class="vempty">مفيش زيارات مسجّلة في المدة دي.</div>';
    const max = Math.max(1, ...out.map((o) => o.v));
    return `<div class="vchart${out.length <= 14 ? ' few' : ''}">${out.map((o) => `<i style="height:${Math.max(4, Math.round((o.v / max) * 100))}%" title="${esc(o.k)}: ${o.v}"></i>`).join('')}</div>`;
  })();
  // تاريخ القراءة بالعربي على يوم القاهرة (مش يوم السيرفر).
  const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const todayAr = (() => {
    const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const [y, m, d] = iso.split('-').map(Number);
    return Number(d) + ' ' + AR_MONTHS[m - 1] + ' ' + y;
  })();
  const gaCard = `<div class="cd gacd"><h2><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/></svg> Google Analytics</h2>
    ${ga.ok ? `<div class="vt"><b>${n((ga.totals || [])[1])}</b><span>زائر · ${esc(VR[vdays])}</span></div>
    <div class="vsplit">
      <div class="vsp"><i class="vm"></i><span>جلسات</span><b>${n((ga.totals || [])[0])}</b></div>
      <div class="vsp"><i class="vg"></i><span>مشاهدات صفحات</span><b>${n((ga.totals || [])[2])}</b></div>
    </div>
    ${(ga.days || []).length ? `<div class="vchart">${(() => { const mx = Math.max(1, ...ga.days.map((d) => d.value)); return ga.days.map((d) => `<i style="height:${Math.max(2, Math.round((d.value / mx) * 100))}%;width:${ga.days.length > 60 ? 2 : ga.days.length > 30 ? 4 : 10}px" title="${d.label}: ${d.value}"></i>`).join(''); })()}</div>` : ''}
    ${(ga.countries || []).length ? `<div class="vgrp"><span class="vgt">البلد</span>${ga.countries.map((c) => `<span class="vcc"><i>${esc(c.label)}</i>${n(c.value)}</span>`).join('')}</div>` : ''}
    ${(ga.devices || []).length ? `<div class="vgrp"><span class="vgt">الجهاز</span>${ga.devices.map((c) => `<span class="vcc"><i>${esc(c.label)}</i>${n(c.value)}</span>`).join('')}</div>` : ''}
    <div class="note">المصدر: جوجل أناليتيكس — خاصية GA4 «eslam-atef-code-ai» (G-XXCBZ6JMDH) عبر Analytics Data API، نفس المدة المختارة فوق. قراءة ${esc(todayAr)}</div>`
      : `<div class="ga0">مفيش رقم زوار دلوقتي — المصدر: جوجل أناليتيكس</div>`}</div>`;
  const visitsCard = `<div class="cd"><h2>${SI.chart} زيارات الموقع</h2>
    <div class="tabs vtabs">${vTabs}</div>
    <div class="vt"><b>${n(vSel.total)}</b><span>زيارة · ${esc(VR[vdays])}</span></div>
    ${visitBars}
    <div class="vsplit">
      <div class="vsp"><i class="vm"></i><span>أعضاء مسجلين</span><b>${n(v1.members)}</b></div>
      <div class="vsp"><i class="vg"></i><span>زوار مش مسجلين</span><b>${n(v1.guests)}</b></div>
    </div>
    <div class="vsplit">
      <div class="vsp"><i class="vm"></i><span>أعضاء مسجلين</span><b>${n(vSel.members)}</b></div>
      <div class="vsp"><i class="vg"></i><span>زوار مش مسجلين</span><b>${n(vSel.guests)}</b></div>
    </div>
    ${pb('نسبة الزيارات من الأعضاء', pctOf(vSel.members, vSel.total))}
    <div class="vgrp"><span class="vgt">البلد</span>${topCountries.length
      ? topCountries.map((c) => `<span class="vcc"><i>${esc(c)}</i>${n(countries[c])}</span>`).join('')
      : '<span class="vcc vc0">مفيش بلد مسجّل لسه</span>'}</div>
    ${chipRow('الجهاز', 'devices')}
    ${chipRow('نظام التشغيل', 'os')}
    ${chipRow('المتصفح', 'browsers')}
    <div class="note">كل فتح لصفحة من صفحات الموقع = زيارة واحدة، بتتسجل في فايربيز على يوم القاهرة. الزيارة عضو لو فيه جلسة دخول، وغير كده زائر. <b>زيارات حسابات الإدارة مستثناة</b> — مش بتتعدّ. العدّاد بدأ ${esc(vStart)}، فمفيش أرقام قبله. البلد من هيدر Vercel المجاني، والجهاز/النظام/المتصفح من User-Agent. مفيش نوع ولا سن — مش موجودين ومش مخترعين.</div></div>`;

  const body = shell('الرئيسية', `<div class="banner">
        <span class="deco">🤖</span>
        <div style="position:relative;z-index:1"><h1>مرحبًا بك في Code&amp;AI 👋</h1>
          <p>لوحة التحكم الخاصة بإدارة جميع محتويات المنصة ومتابعة الأداء.</p></div>

      </div>
      <div class="sts">${statCards}</div>
      <div class="grid2">
        <div class="cd"><h2>${SI.chart} نشاط المنصة</h2>
          <div class="tabs"><a class="${span === 7 ? 'on' : ''}" href="/admin?days=7">7 أيام</a><a class="${span === 30 ? 'on' : ''}" href="/admin?days=30">30 يومًا</a><a class="${span === 90 ? 'on' : ''}" href="/admin?days=90">90 يومًا</a></div>
          ${lineChart(span, buckets)}
          <div class="note">الرسم من تواريخ إنشاء المقالات في فايربيز (كل المقالات، منشورة ومسودات): ${inSpan} مقال خلال آخر ${span} يومًا من إجمالي ${articles.length}.</div></div>
        <div class="cd"><h2>${SI.chart} أداء المنصة</h2>
          <div class="perf2">
            ${gaCard}
          </div>
        </div>
      </div>
      <div class="grid3">
        <div class="cd"><h2>${SI.bolt} المهام السريعة</h2>
          <div class="qa"><a class="q1" href="#">+ إضافة مقال</a><a class="q2" href="#">+ إضافة كورس</a><a class="q3" href="/admin/users">إدارة المستخدمين</a></div></div>
        <div class="cd"><h2>${SI.act} آخر النشاطات</h2><div class="feed">${feed || '<div class="note">مفيش نشاط مسجّل.</div>'}</div></div>
        <div class="cd"><h2>${SI.grid} الأقسام والمحتوى</h2>
          <table class="tbl"><thead><tr><th>القسم</th><th>النسبة</th><th>العدد</th><th>الحالة</th></tr></thead><tbody>${rows}</tbody></table></div>
      </div>`);
  return adminDoc({ title: 'لوحة التحكم', email: '', css: PANEL_CSS, body: body, scripts: USERS_SDK });
}

// Sections an editor can be given permissions on, and the three actions per section.
const SECTIONS = ['articles', 'courses', 'games', 'tools', 'exams'];
const ACTIONS = ['add', 'edit', 'delete'];
const json = (res, code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify(obj)); };

// Saves an edit to another account: profile fields, full-admin role, and per-section permissions.
// The write is made with the caller's own ID token, so the Firestore rules decide whether it lands;
// this route only adds the check that the caller is an admin before anything is sent.
async function saveUser(req, res) {
  const body = await readJson(req);
  const idToken = body.idToken;
  if (!idToken) return json(res, 400, { ok: false, error: 'missing token' });
  let u = null;
  try {
    const r = await fetch(AUTH, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
    const j = await r.json();
    u = (j && j.users && j.users[0]) || null;
  } catch (e) { u = null; }
  if (!u) return json(res, 401, { ok: false, error: 'جلسة غير صالحة' });
  const allow = DEFAULT_ALLOW.concat((process.env.ADMIN_EMAILS || '').split(',')).map((x) => x.trim().toLowerCase()).filter(Boolean);
  const byEmail = !!u.email && allow.includes(String(u.email).toLowerCase());
  const role = byEmail ? 'admin' : await roleOf(u.localId, idToken).catch(() => '');
  if (!byEmail && !ADMIN_ROLES.includes(String(role || '').trim())) return json(res, 403, { ok: false, error: 'الحساب ده مش إدارة' });

  const uid = String(body.uid || '');
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(uid)) return json(res, 400, { ok: false, error: 'uid غير صالح' });
  const f = body.fields || {};
  const out = {};
  ['name', 'phone', 'whatsapp', 'country'].forEach((k) => {
    if (typeof f[k] === 'string') out[k] = { stringValue: f[k].slice(0, 120) };
  });
  if (f.role !== undefined) {
    if (f.role !== 'student' && f.role !== 'admin') return json(res, 400, { ok: false, error: 'صلاحية غير معروفة' });
    out.role = { stringValue: f.role };
  }
  if (f.perms !== undefined) {
    const m = {};
    SECTIONS.forEach((sec) => {
      const p = (f.perms && f.perms[sec]) || {};
      const mm = {};
      ACTIONS.forEach((a) => { mm[a] = { booleanValue: p[a] === true }; });
      m[sec] = { mapValue: { fields: mm } };
    });
    out.perms = { mapValue: { fields: m } };
  }
  const keys = Object.keys(out);
  if (!keys.length) return json(res, 400, { ok: false, error: 'مفيش حقول' });
  out.updatedAt = { timestampValue: new Date().toISOString() };
  keys.push('updatedAt');
  const mask = keys.map((k) => 'updateMask.fieldPaths=' + k).join('&');
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/users/${uid}?${mask}&key=${KEY}`;
  const w = await fetch(url, { method: 'PATCH', headers: { Authorization: 'Bearer ' + idToken, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: out }) });
  if (!w.ok) { const t = await w.text(); return json(res, w.status, { ok: false, error: 'فايربيز رفض التعديل (' + w.status + ')', detail: t.slice(0, 200) }); }
  return json(res, 200, { ok: true });
}

async function readJson(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (e) { return {}; }
}

module.exports = async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'eslamatef-sepia.vercel.app';
  const path = String(req.url || '').split('?')[0];

  // قايمة كل حسابات Firebase Auth — بتتنده من /api/admin-users (route في vercel.json)
  // أو من /api/admin.js?view=users. الملف في _lib عشان عدد الدوال يفضل ١٢.
  if (String(req.url || '').indexOf('view=users') > -1 || path.endsWith('/api/admin-users')) {
    return require('./_lib/adminUsers')(req, res);
  }

  if (path.endsWith('/admin/logout')) {
    clearCookie(res);
    res.statusCode = 302; res.setHeader('Location', '/admin');
    return res.end();
  }

  if (path.endsWith('/admin/login')) {
    const body = await readJson(req);
    res.setHeader('Content-Type', 'application/json');
    if (!enabled()) { res.statusCode = 503; return res.end(JSON.stringify({ ok: false, error: 'ADMIN_COOKIE_SECRET مش مضبوط على الخادم' })); }
    const idToken = body.idToken;
    if (!idToken) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'missing token' })); }
    let j;
    try {
      const r = await fetch(AUTH, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
      j = await r.json();
    } catch (e) { j = {}; }
    const u = j && j.users && j.users[0];
    if (!u) { res.statusCode = 401; return res.end(JSON.stringify({ ok: false, error: 'جلسة غير صالحة' })); }
    const role = await roleOf(u.localId, idToken).catch(() => null);
    const allow = DEFAULT_ALLOW.concat((process.env.ADMIN_EMAILS || '').split(',')).map((x) => x.trim().toLowerCase()).filter(Boolean);
    const byEmail = u.email && allow.includes(String(u.email).toLowerCase());
    if (!byEmail && !ADMIN_ROLES.includes(String(role || '').trim())) {
      res.statusCode = 403;
      return res.end(JSON.stringify({ ok: false, error: 'الحساب ده مش حساب إدارة: ' + (u.email || '') }));
    }
    setCookie(res, u.localId, u.email || '', idToken);
    return res.end(JSON.stringify({ ok: true }));
  }

  if (path.endsWith('/admin/users/save')) return saveUser(req, res);
  if (path.endsWith('/admin/seed')) return seedContent(req, res);

  const ap = String(path || '').split('/').filter(Boolean);
  // صفحات وكلاء آسر: /admin/aser/<slug> بيودّي لصفحة الوكيل نفسها.
  if (ap[0] === 'admin' && ap[1] === 'aser') {
    res.statusCode = 302;
    res.setHeader('Location', '/admin/a/' + String(ap[2] || ''));
    return res.end();
  }
  if (ap[0] === 'admin' && ap[1] === 'a' && ap[2]) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    const slug = String(ap[2]);
    // One page per agent: the telegram agent is عمرو (slug amr); the old مصطفى link goes there.
    if (slug === 'mostafa') { res.statusCode = 302; res.setHeader('Location', '/admin/a/amr'); return res.end(); }
    // اللينك القديم بيلال كان مكتوب bilal، والسلاج الصح belal.
    if (slug === 'bilal') { res.statusCode = 302; res.setHeader('Location', '/admin/a/belal'); return res.end(); }
    const cfg = agentPages()[slug];
    if (!cfg) { res.statusCode = 404; return res.end('<h1>404</h1>'); }
    if (LOCKED_SLUGS.has(slug)) {
      res.statusCode = 403;
      return res.end('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'
        + '<meta name="viewport" content="width=device-width,initial-scale=1"><title>الكارت مقفول</title></head>'
        + '<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#F4F8FD;font-family:system-ui,\'Segoe UI\',Tahoma,sans-serif">'
        + '<div style="background:#fff;border:1px solid #E6EFF8;border-radius:18px;padding:26px 22px;max-width:420px;text-align:center">'
        + '<div style="font-size:30px">🔒</div>'
        + '<h1 style="font-size:17px;margin:10px 0 6px;color:#0F172A">كارت ' + esc(cfg.name) + ' مقفول</h1>'
        + '<p style="font-size:13px;color:#475569;margin:0 0 14px">الكارت ظاهر على اللوحة بس مش مفتوح للاستخدام دلوقتي.</p>'
        + '<a href="/admin/agents" style="display:inline-block;background:#0284C7;color:#fff;border-radius:11px;padding:9px 16px;font-size:13px;font-weight:800;text-decoration:none">رجوع للوكلاء</a>'
        + '</div></body></html>');
    }
    const isAdm = !!session(req);
    const payload = Object.assign({ key: KEY, project: PROJECT, sdk: SDK, admin: isAdm }, cfg);
    // صفحة الكارت الحر: كروت في agentCards/<doc>/cards، و«+ كارت جديد» لصاحب الكارت وللإدارة.
    // كارت وكيل تليجرام (عمرو) مستنده agentCards/telegram، والباقي بنفس السلاج.
    const CARD_PAGE = ASER_SLUGS.indexOf(slug) > -1
      || slug === 'sara' || slug === 'omar' || slug === 'yassin'
      || slug === 'amr'
      || ADAM_SLUGS.indexOf(slug) > -1;
    if (CARD_PAGE) return res.end(renderAserPage(Object.assign({}, payload, {
      collection: 'agentCards', doc: slug === 'amr' ? 'telegram' : slug, cards: ASER_CARDS,
      // صاحب الكارت بيدخل بإيميله هو؛ وكروت آسر لسه آسر يقدر يكتبها كمان.
      editEmail: [agentCardOwner(slug), ASER_SLUGS.indexOf(slug) > -1 ? ASER_EDIT_EMAIL : ''].filter(Boolean).join(','),
      seriesApprove: slug === 'sameh',
      extra: ASER_SLUGS.indexOf(slug) > -1 ? { ownerUid: '', owner: 'aser' } : { ownerUid: '', owner: '' },
    })));
    if (slug === 'kareem') return res.end(renderKareem(Object.assign({}, payload, { email: agentCardOwner(slug) })));
    if (slug === 'belal') return res.end(renderBelal(Object.assign({}, payload, { email: agentCardOwner(slug) })));
    if (WORK_SLUGS.has(slug)) return res.end(renderWorks(Object.assign({ slug: slug }, payload, { email: agentCardOwner(slug) || WORK_EDIT_EMAIL[slug] || '' })));
    // كارت على اللوحة الحقيقية: بنقراه بالسيرفر وندفنه في الصفحة، عشان الصفحة متحتاجش تسجيل دخول.
    if (cfg.board) {
      let boardData = null;
      try { boardData = await readCard(cfg.board); } catch (e) { boardData = null; }
      return res.end(renderAgentPage(slug, Object.assign({}, payload, { boardData: boardData, email: agentCardOwner(slug) })));
    }
    return res.end(renderAgentPage(slug, Object.assign({}, payload, { email: agentCardOwner(slug) })));
  }

  const who = session(req);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (!who) return res.end(signInPage(host));
  const parts = String(path || '').split('/').filter(Boolean);
  const seg = parts[1] || '';
  if (seg === 'users') return res.end(usersPage(host, who));
  if (seg === 'agents') {
    return res.end(agentsPage());
  }
  if (seg === 'articles' && parts[2] === 'body') {
    const id = String((String(req.url || '').split('?')[1] || '').match(/id=([^&]+)/) || [])[1] || '';
    const snap = eduSnap();
    const it = (Array.isArray(snap.articles) ? snap.articles : []).find((a) => String(a._id || '') === decodeURIComponent(id));
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(JSON.stringify({ ok: !!it, content: it ? (it.content || it.htmlCode || '') : '' }));
  }
  if (seg === 'articles') return res.end(contentPage('articles', host, who));
  if (seg === 'courses') return res.end(contentPage('courses', host, who));
  if (seg === 'games') {
    const gid = parts[2] || '';
    if (gid) { const html = await codePage('games', gid, host, who); if (html) return res.end(html); res.statusCode = 404; return res.end('<h1>404</h1>'); }
    return res.end(itemsPage('games', host, who));
  }
  if (seg === 'tools') {
    const tid = parts[2] || '';
    if (tid) { const html = await codePage('tools', tid, host, who); if (html) return res.end(html); res.statusCode = 404; return res.end('<h1>404</h1>'); }
    return res.end(itemsPage('tools', host, who));
  }
  if (seg === 'education') {
    const gslug = parts[2] || '', gsec = parts[3] || '';
    if (!gslug) return res.end(educationPage(host, who));
    const html = gsec ? await eduSectionPage(host, gslug, gsec) : eduGradePage(host, gslug);
    if (html) return res.end(html);
    res.statusCode = 404;
    return res.end('<h1>404</h1>');
  }
  if (seg) { res.statusCode = 404; res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end('<h1>404</h1>'); }
  const q = String(req.url || '').split('?')[1] || '';
  const days = (q.match(/days=(\d+)/) || [])[1] || '30';
  const vrange = (q.match(/v=(\d+)/) || [])[1] || '7';
  const html = await homePage(host, who, 'a', days, vrange);
  res.end(html);
};
