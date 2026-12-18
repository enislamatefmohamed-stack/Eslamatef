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
// The password never lives in code or in the environment. Only a salted scrypt hash does,
// in the server-only Firestore document settings/adminAuth (read with the Admin SDK).
// ADMIN_PASSWORD in the environment is kept as a last-resort fallback.
const PASSWORD = process.env.ADMIN_PASSWORD || '';
let _adminMod = null;
function adminSdk() {
  if (_adminMod !== null) return _adminMod;
  try {
    const admin = require('firebase-admin');
    if (!admin.apps.length) {
      const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY || process.env.FIREBASE_SERVICE_ACCOUNT || '';
      if (!raw) { _adminMod = false; return _adminMod; }
      let sa = null;
      try { sa = JSON.parse(raw); } catch (e) { try { sa = JSON.parse(Buffer.from(raw, 'base64').toString('utf8')); } catch (e2) { sa = null; } }
      if (!sa) { _adminMod = false; return _adminMod; }
      if (sa.private_key && sa.private_key.indexOf('\\n') >= 0) sa.private_key = sa.private_key.replace(/\\n/g, '\n');
      admin.initializeApp({ credential: admin.credential.cert(sa), projectId: PROJECT });
    }
    _adminMod = admin;
  } catch (e) { _adminMod = false; }
  return _adminMod;
}
async function hashDoc() {
  const admin = adminSdk();
  if (!admin) return null;
  try {
    const snap = await admin.firestore().doc('settings/adminAuth').get();
    if (!snap.exists) return null;
    const d = snap.data() || {};
    if (!d.hash || !d.salt) return null;
    return { hash: String(d.hash), salt: String(d.salt), N: Number(d.N) || 16384, r: Number(d.r) || 8, p: Number(d.p) || 1, len: Number(d.len) || 64 };
  } catch (e) { return null; }
}
const pwEnabled = () => true;
const TRIES = new Map();
const LIMIT = 5, WINDOW_MS = 15 * 60 * 1000;
function tooMany(ip) {
  const now = Date.now();
  const r = TRIES.get(ip);
  if (!r || r.until < now) { TRIES.set(ip, { n: 0, until: now + WINDOW_MS }); return false; }
  return r.n >= LIMIT;
}
function countTry(ip) {
  const now = Date.now();
  const r = TRIES.get(ip);
  if (!r || r.until < now) { TRIES.set(ip, { n: 1, until: now + WINDOW_MS }); return; }
  r.n += 1;
}
function pwOK(given, doc) {
  if (!doc) return false;
  const got = crypto.scryptSync(String(given || ''), Buffer.from(doc.salt, 'hex'), doc.len, { N: doc.N, r: doc.r, p: doc.p });
  const want = Buffer.from(doc.hash, 'hex');
  if (got.length !== want.length) return false;
  return crypto.timingSafeEqual(got, want);
}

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
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>`;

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
  var b=el('pwgo'); if(b){b.disabled=!!on; b.style.opacity=on?'.65':'1';}
  var g=el('g'); if(g){g.disabled=!!on; g.style.opacity=on?'.6':'1';}
}
function code(e){return (e&&e.code)?String(e.code):((e&&e.message)?String(e.message):'unknown');}
function signIn(idToken){
  return fetch('/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:idToken})})
    .then(function(r){ return r.json().then(function(j){ return {status:r.status,body:j}; }); });
}
function pwGo(){
  var i=el('pw'); var v=i?i.value:'';
  if(!v){ show('اكتب كلمة السر الأول.'); return; }
  show(''); busy(true);
  fetch('/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:v})})
    .then(function(r){ return r.json().then(function(j){ return {status:r.status,body:j}; }); })
    .then(function(x){
      if(x.body&&x.body.ok){ location.reload(); return; }
      busy(false); show((x.body&&x.body.error)||'كلمة السر غلط');
      if(i&&x.status===401){ i.value=''; i.focus(); }
    })
    .catch(function(){ busy(false); show('تعذر الاتصال بالخادم. جرّب تاني.'); });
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
      else if(c==='auth/popup-blocked'||c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request'){ show('المتصفح منع نافذة جوجل أو إنك قفلتها. جرّب تاني أو استخدم كلمة السر.'); }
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
document.addEventListener('submit',function(e){ if(e.target&&e.target.id==='pwf'){ e.preventDefault(); pwGo(); } });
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
  const body = `${SDK}<div class="sg"><div class="bx">
  <svg width="46" height="46" viewBox="0 0 24 24" fill="currentColor" style="margin:0 auto;color:#0284C7"><path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1zm-3 0h-4V7a2 2 0 0 1 4 0v2z"/></svg>
  <h1>لوحة التحكم</h1>
  <p>سجّل الدخول بحساب جوجل الخاص بالإدارة.</p>
  <div id="boot">بنشوف حالة الدخول…</div>
  <div id="signin" style="display:none">
  <form id="pwf" autocomplete="off" style="display:flex;flex-direction:column;gap:10px;margin-top:6px">
    <input id="pw" type="password" name="password" placeholder="كلمة السر" autocomplete="current-password"
      style="width:100%;box-sizing:border-box;padding:12px 14px;border:1.5px solid #E2E8F0;border-radius:12px;font-family:inherit;font-size:15px;text-align:center;direction:ltr">
    <button id="pwgo" type="submit" class="gbtn" style="justify-content:center">دخول</button>
  </form>
  <div style="margin:16px 0 10px;color:#94A3B8;font-size:12px;font-weight:700">أو</div>
  <button class="gbtn" id="g" type="button" style="background:#fff;color:#334155;border:1.5px solid #E2E8F0">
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
  </div></div>`;
  return page({ host, path: '/admin', title: 'لوحة التحكم', description: 'لوحة تحكم الموقع', body, current: '', extraJs: FIREBASE + `var _st=document.createElement('style');_st.textContent=${JSON.stringify(CSS2)};document.head.appendChild(_st);`, noFab: true });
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

async function dashboard(host, who) {
  const [articles, courses, usersOrNull, notifs] = await Promise.all([
    list('articles', ['title', 'status', 'category', 'isPublished', 'updatedAt', 'createdAt'], { live: true }).catch(() => []),
    list('courses', ['title', 'isPublished', 'isHidden', 'hidden', 'lessons'], { live: true }).catch(() => []),
    listAs('users', ['name', 'fullName', 'role', 'email', 'createdAt'], null).catch(() => null),
    list('notifications', ['title', 'createdAt'], { live: true }).catch(() => []),
  ]);
  const users = usersOrNull || [];
  const pub = articles.filter((a) => a.isPublished !== false && a.status !== 'مسودة');
  const drafts = articles.length - pub.length;
  const lessonCount = courses.reduce((n, c) => n + (Array.isArray(c.lessons) ? c.lessons.length : 0), 0);

  const stat = (n, l) => `<div class="stt"><b>${n}</b><span>${l}</span></div>`;
  const artRows = articles.slice().sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    .slice(0, 25).map((a) => {
      const live = a.isPublished !== false && a.status !== 'مسودة';
      return `<tr><td class="t">${esc(a.title || '(بدون عنوان)')}</td><td>${esc(a.category || '-')}</td>
      <td><span class="bdg ${live ? 'g' : 'o'}">${live ? 'منشور' : 'مسودة'}</span></td><td>${esc(fmt(a.updatedAt || a.createdAt))}</td></tr>`;
    }).join('');

  const courseRows = courses.map((c) => {
    const hidden = c.isHidden === true || c.hidden === true || c.isPublished === false;
    const n = Array.isArray(c.lessons) ? c.lessons.length : 0;
    return `<tr><td class="t">${esc(c.title || '(بدون عنوان)')}</td><td>${n}</td>
    <td><span class="bdg ${hidden ? 'o' : 'g'}">${hidden ? 'مخفي' : 'ظاهر'}</span></td></tr>`;
  }).join('');

  const memberRows = users.slice(0, 20).map((u) => `<tr><td class="t">${esc(u.name || u.fullName || '(بدون اسم)')}</td>
  <td><span class="bdg b">${esc(u.role || 'عضو عادي')}</span></td><td>${esc(fmt(u.createdAt))}</td></tr>`).join('');

  const body = `<div class="aw">
  <div class="who"><span>مسجّل الدخول: ${esc(who.email)}</span>
    <form method="POST" action="/admin/logout"><button type="submit">خروج</button></form></div>
  <div class="stats">${stat(articles.length, 'مقال')}${stat(pub.length, 'منشور')}${stat(drafts, 'مسودة')}${stat(courses.length, 'كورس')}${stat(lessonCount, 'محاضرة')}${stat(users.length, 'عضو')}${stat(notifs.length, 'إشعار')}</div>
  <div class="ac"><h2>المقالات</h2><table class="tb"><thead><tr><th>العنوان</th><th>التصنيف</th><th>الحالة</th><th>آخر تحديث</th></tr></thead><tbody>${artRows}</tbody></table></div>
  <div class="ac"><h2>الكورسات</h2><table class="tb"><thead><tr><th>الكورس</th><th>محاضرات</th><th>الحالة</th></tr></thead><tbody>${courseRows}</tbody></table></div>
  <div class="ac"><h2>الأعضاء${usersOrNull ? ' (أول 20)' : ''}</h2>${usersOrNull
    ? `<table class="tb"><thead><tr><th>الاسم</th><th>الدور</th><th>التسجيل</th></tr></thead><tbody>${memberRows}</tbody></table>`
    : `<p style="color:var(--mut);font-size:13px;margin:0">قائمة الأعضاء محتاجة صلاحية إدارة في Firestore (القواعد الحالية بترفض القراءة). باقي الأقسام شغالة عادي.</p>`}</div>
  <div class="ac" style="color:var(--mut);font-size:13px">هذه النسخة للعرض فقط. الإضافة والتعديل لسه في لوحة Flutter.</div>
  </div><style>${CSS2}</style>`;
  return page({ host, path: '/admin', title: 'لوحة التحكم', description: 'لوحة تحكم الموقع', body, current: '', noFab: true });
}

async function readJson(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (e) { return {}; }
}

module.exports = async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'eslamatef-sepia.vercel.app';
  const path = String(req.url || '').split('?')[0];

  if (path.endsWith('/admin/logout')) {
    clearCookie(res);
    res.statusCode = 302; res.setHeader('Location', '/admin');
    return res.end();
  }

  if (path.endsWith('/admin/set-password')) {
    res.setHeader('Content-Type', 'application/json');
    const body = await readJson(req);
    if (req.method !== 'POST') { res.statusCode = 405; return res.end(JSON.stringify({ ok: false, error: 'method' })); }
    const pw = String(body.password || '');
    const given = body && body.salt && body.hash ? {
      salt: String(body.salt), hash: String(body.hash),
      N: Number(body.N) || 16384, r: Number(body.r) || 8, p: Number(body.p) || 1, len: Number(body.len) || 64
    } : null;
    if (!given && pw.length < 12) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'كلمة السر قصيرة (١٢ حرف على الأقل)' })); }
    const admin = adminSdk();
    if (!admin) { res.statusCode = 503; return res.end(JSON.stringify({ ok: false, error: 'خدمة السيرفر مش مضبوطة (Service Account)' })); }
    let who = null;
    try { who = await admin.auth().verifyIdToken(String(body.idToken || '')); } catch (e) { who = null; }
    if (!who) { res.statusCode = 401; return res.end(JSON.stringify({ ok: false, error: 'جلسة غير صالحة' })); }
    const email = String(who.email || '').toLowerCase();
    const allow = (process.env.ADMIN_EMAILS || DEFAULT_ALLOW.join(',')).split(',').map(function (v) { return v.trim().toLowerCase(); });
    if (allow.indexOf(email) < 0) { res.statusCode = 403; return res.end(JSON.stringify({ ok: false, error: 'الحساب ده مش إدارة' })); }
    let saltHex, hashHex, N, r, pp, len;
    if (given) {
      saltHex = given.salt; hashHex = given.hash; N = given.N; r = given.r; pp = given.p; len = given.len;
      if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(hashHex) || hashHex.length !== len * 2) {
        res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'هاش غير صالح' }));
      }
    } else {
      const salt = crypto.randomBytes(16);
      N = 16384; r = 8; pp = 1; len = 64;
      saltHex = salt.toString('hex');
      hashHex = crypto.scryptSync(pw, salt, len, { N: N, r: r, p: pp }).toString('hex');
    }
    try {
      await admin.firestore().doc('settings/adminAuth').set({
        alg: 'scrypt', salt: saltHex, hash: hashHex,
        N: N, r: r, p: pp, len: len,
        updatedAt: new Date().toISOString(), updatedBy: email
      });
    } catch (e) {
      res.statusCode = 500; return res.end(JSON.stringify({ ok: false, error: 'تعذر حفظ الهاش: ' + (e && e.message ? e.message : 'unknown') }));
    }
    return res.end(JSON.stringify({ ok: true }));
  }

  if (path.endsWith('/admin/login')) {
    const body = await readJson(req);
    res.setHeader('Content-Type', 'application/json');
    if (!enabled()) { res.statusCode = 503; return res.end(JSON.stringify({ ok: false, error: 'ADMIN_COOKIE_SECRET مش مضبوط على الخادم' })); }
    if (typeof body.password === 'string') {
      const xff = String(req.headers['x-forwarded-for'] || '').split(',').map(function (v) { return v.trim(); }).filter(Boolean);
      const ip = String(req.headers['x-real-ip'] || (xff.length ? xff[xff.length - 1] : '') || 'unknown').trim();
      if (tooMany(ip)) { res.statusCode = 429; return res.end(JSON.stringify({ ok: false, error: 'محاولات دخول كتير. استنى ١٥ دقيقة وجرّب تاني.' })); }
      const doc = await hashDoc();
      if (!doc && PASSWORD.length >= 12) {
        const x = crypto.createHash('sha256').update(String(body.password || '')).digest();
        const y = crypto.createHash('sha256').update(PASSWORD).digest();
        if (x.length === y.length && crypto.timingSafeEqual(x, y)) { TRIES.delete(ip); setCookie(res, 'pw-admin', 'admin', ''); return res.end(JSON.stringify({ ok: true })); }
        countTry(ip); res.statusCode = 401; return res.end(JSON.stringify({ ok: false, error: 'كلمة السر غلط' })); }
      if (!doc) { res.statusCode = 503; return res.end(JSON.stringify({ ok: false, error: 'الدخول بكلمة السر مش مضبوط على الخادم' })); }
      if (!pwOK(body.password, doc)) { countTry(ip); res.statusCode = 401; return res.end(JSON.stringify({ ok: false, error: 'كلمة السر غلط' })); }
      TRIES.delete(ip);
      setCookie(res, 'pw-admin', 'admin', '');
      return res.end(JSON.stringify({ ok: true }));
    }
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

  const who = session(req);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (!who) return res.end(signInPage(host));
  const html = await dashboard(host, who);
  res.end(html);
};
