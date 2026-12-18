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

const BOARD = { project: 'ghorfet-el-edara', key: 'AIzaSyAhwX_OkrWigELWZHOhxujioYsKiegaH2o' };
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
function playData() {
  try {
    const fs = require('fs'), pathMod = require('path');
    const src = fs.readFileSync(pathMod.join(process.cwd(), 'server', 'play.js'), 'utf8');
    const m = src.match(/const DATA = (\{[\s\S]*?\});\nconst CATS/);
    return m ? JSON.parse(m[1]) : { games: [], tools: [] };
  } catch (e) { return { games: [], tools: [] }; }
}
function eduData() {
  try {
    const fs = require('fs'), pathMod = require('path');
    const ex = JSON.parse(fs.readFileSync(pathMod.join(process.cwd(), 'server', 'data', 'exams.json'), 'utf8'));
    return { exams: ex.exams || [] };
  } catch (e) { return { exams: [] }; }
}

const ICONS = {
  articles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H16l4 4v10.5A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M15 4v5h5"/><path d="M8 13h8M8 16.5h5"/></svg>',
  tools: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6.5a3.5 3.5 0 0 0 4.6 4.6l-8.2 8.2a2.1 2.1 0 0 1-3-3z"/><path d="M17.5 3.2 20.8 6.5 18 9.3l-3.3-3.3z"/><path d="M6.2 4.5 9 7.3 6.6 9.7 3.8 6.9a2 2 0 0 1 2.4-2.4z"/></svg>',
  games: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="19" height="10.5" rx="4.5"/><path d="M7 10.5v3.5M5.2 12.2h3.6"/><circle cx="16" cy="11.4" r="1"/><circle cx="18.2" cy="13.6" r="1"/></svg>',
  courses: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9a3 3 0 0 1 3 3v11a2.5 2.5 0 0 0-2.5-2.5H3z"/><path d="M21 6.5A1.5 1.5 0 0 0 19.5 5H15a3 3 0 0 0-3 3v11a2.5 2.5 0 0 1 2.5-2.5H21z"/></svg>',
  agents: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 8V4.5"/><circle cx="12" cy="3.4" r="1.3"/><circle cx="9" cy="13" r="1.1"/><circle cx="15" cy="13" r="1.1"/><path d="M9.5 16.5h5"/></svg>',
  education: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 8.6 12 4.3l9.2 4.3L12 12.9z"/><path d="M6.2 10.7v4.6c0 1.6 2.6 2.9 5.8 2.9s5.8-1.3 5.8-2.9v-4.6"/><path d="M21.2 8.6v5.2"/></svg>',
};

const HOME_CSS = `<style>
.aw{max-width:1180px;margin:0 auto;padding:14px 12px 40px}
.who{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#fff;border:1px solid #E8EDF3;border-radius:16px;padding:10px 14px;margin-bottom:16px;font-size:13px;color:#64748B;box-shadow:0 1px 2px rgba(15,23,42,.04)}
.who form{margin:0}.who button{border:1px solid #E2E8F0;background:#fff;color:#0F172A;border-radius:10px;padding:7px 14px;font:inherit;font-weight:800;font-size:12px}
/* ---------- A: شبكة بطاقات ---------- */
.kg{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
@media(min-width:700px){.kg{grid-template-columns:repeat(3,1fr);gap:16px}}
@media(min-width:1080px){.kg{grid-template-columns:repeat(6,1fr);gap:14px}}
.kc{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;background:#fff;border:1px solid #EDF1F6;border-radius:22px;padding:20px 12px 16px;box-shadow:0 8px 24px rgba(15,23,42,.06);transition:transform .18s ease,box-shadow .18s ease}
.kc:active{transform:scale(.975)}
@media(hover:hover){.kc:hover{transform:translateY(-3px);box-shadow:0 14px 30px rgba(2,132,199,.16)}}
.kc .ic{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;background:linear-gradient(150deg,#E0F2FE,#F0F9FF);color:#0284C7}
.kc .ic svg{width:24px;height:24px}
.kc .n{font-size:30px;font-weight:900;color:#0F172A;line-height:1;letter-spacing:-.5px}
.kc .l{font-size:14px;font-weight:900;color:#0F172A}
.kc .d{font-size:11px;color:#94A3B8;line-height:1.5}
/* ---------- B: صفوف أنيقة ---------- */
.rg{display:grid;grid-template-columns:1fr;gap:10px}
@media(min-width:700px){.rg{grid-template-columns:repeat(2,1fr);gap:14px}}
@media(min-width:1080px){.rg{grid-template-columns:repeat(3,1fr)}}
.rc{display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #EDF1F6;border-radius:20px;padding:16px 18px;box-shadow:0 6px 18px rgba(15,23,42,.05);transition:transform .18s ease,box-shadow .18s ease}
.rc:active{transform:scale(.985)}
@media(hover:hover){.rc:hover{box-shadow:0 12px 26px rgba(2,132,199,.14);transform:translateY(-2px)}}
.rc .ic{flex:none;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:#F0F9FF;color:#0284C7;border:1px solid #DBEAFE}
.rc .ic svg{width:25px;height:25px}
.rc .tx{min-width:0;flex:1}
.rc .l{font-size:15px;font-weight:900;color:#0F172A}
.rc .d{font-size:11.5px;color:#94A3B8;margin-top:2px}
.rc .n{font-size:26px;font-weight:900;color:#0284C7;line-height:1;letter-spacing:-.5px}
</style>`;

const ADMIN_BASE = `<style>
:root{--p:#0284C7;--cy:#06B6D4;--ink:#0F172A;--mut:#64748B;--mut2:#94A3B8;--bd:#E8EDF3;--card:#fff;--bg:#F6F9FC}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{font-family:'Cairo',system-ui,-apple-system,'Segoe UI',sans-serif;background:radial-gradient(1200px 400px at 50% -120px,#E8F6FD 0%,#F6F9FC 55%) ,#F6F9FC;color:var(--ink);min-height:100vh;-webkit-font-smoothing:antialiased}
a{color:inherit}
.adhd{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.86);backdrop-filter:blur(10px);border-bottom:1px solid var(--bd)}
.adhd .in{max-width:1180px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:11px 14px}
.adhd img{width:34px;height:34px;border-radius:10px;object-fit:cover;background:#E0F2FE}
.adhd .tt{font-size:15px;font-weight:900;line-height:1.2}
.adhd .tt small{display:block;font-size:10.5px;font-weight:800;color:var(--p);letter-spacing:.2px}
.adhd .sp{flex:1}
.adhd .em{font-size:11.5px;color:var(--mut);max-width:42vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.adhd form{margin:0}
.adhd .out{border:1px solid var(--bd);background:#fff;color:var(--ink);border-radius:11px;padding:7px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer}
@media(max-width:520px){.adhd .em{display:none}}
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
</head><body>
<header class="adhd"><div class="in">
  <img src="/t/assets/images/logo.webp" alt="" onerror="this.style.display='none'">
  <div class="tt">لوحة التحكم<small>Code &amp; AI</small></div>
  <div class="sp"></div>
  ${o.email ? `<span class="em">${esc(o.email)}</span>` : ''}
  ${o.email ? `<form method="POST" action="/admin/logout"><button class="out" type="submit">خروج</button></form>` : ''}
</div></header>
<main>${o.body || ''}</main>
${o.scripts || ''}
</body></html>`;
}

function shell(host, who, title, inner, css) {
  return adminDoc({ title: title, email: who.email, css: (css || '') + HOME_CSS, body: `<div class="aw">${inner}</div>` });
}

async function homePage(host, who, variant) {
  const [articles, courses, agents] = await Promise.all([
    list('articles', ['title', 'status', 'isPublished', 'updatedAt'], { live: true }).catch(() => []),
    list('courses', ['title', 'isPublished', 'lessons'], { live: true }).catch(() => []),
    boardList('agentCards', ['name']),
  ]);
  const play = playData();
  const edu = eduData();
  const items = [
    ['articles', 'المقالات', articles.length, 'مقالات الموقع وحالتها'],
    ['tools', 'الأدوات', play.tools.length, 'أدوات جاهزة للاستخدام'],
    ['games', 'الألعاب', play.games.length, 'ألعاب تعليمية تفاعلية'],
    ['courses', 'الكورسات', courses.length, 'كورسات ومحاضرات'],
    ['agents', 'الوكلاء', agents.length, 'وكلاء العمل وحالتهم'],
    ['education', 'التعليم', edu.exams.length, 'اختبارات ومراجعات'],
  ];
  const v = variant === 'b' ? 'b' : 'a';
  const inner = v === 'a'
    ? `<div class="kg">${items.map(([k, l, n, d]) => `<div class="kc"><div class="ic">${ICONS[k]}</div><div class="n">${n}</div><div class="l">${esc(l)}</div><div class="d">${esc(d)}</div></div>`).join('')}</div>`
    : `<div class="rg">${items.map(([k, l, n, d]) => `<div class="rc"><div class="ic">${ICONS[k]}</div><div class="tx"><div class="l">${esc(l)}</div><div class="d">${esc(d)}</div></div><div class="n">${n}</div></div>`).join('')}</div>`;
  return shell(host, who, 'لوحة التحكم', inner, HOME_CSS);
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

  const who = session(req);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (!who) return res.end(signInPage(host));
  const seg = String(path || '').split('/').filter(Boolean)[1] || '';
  if (seg) { res.statusCode = 404; res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end('<h1>404</h1>'); }
  const html = await homePage(host, who, process.env.ADMIN_CARDS_VARIANT || 'a');
  res.end(html);
};
