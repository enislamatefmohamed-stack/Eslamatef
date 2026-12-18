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
  const body = `${SDK}<div class="sg"><div class="bx">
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

const A_CSS = `<style>
.aw{max-width:980px;margin:0 auto;padding:16px 12px 40px}
.who{display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:10px 14px;margin-bottom:14px;font-size:13px;color:var(--mut)}
.who form{margin:0}.who button{border:1px solid var(--bd);background:#fff;color:var(--ink);border-radius:10px;padding:7px 14px;font:inherit;font-weight:800;font-size:12px}
.kg{display:grid;grid-template-columns:1fr;gap:12px}
@media(min-width:620px){.kg{grid-template-columns:1fr 1fr}}
.kc{display:block;text-decoration:none;background:var(--card);border:1.4px solid var(--bd);border-radius:20px;padding:20px 18px;box-shadow:0 6px 16px rgba(15,23,42,.05);transition:.15s}
.kc:hover{transform:translateY(-2px);border-color:var(--cy)}
.kc .n{font-size:34px;font-weight:900;color:var(--cy);line-height:1}
.kc .l{font-size:17px;font-weight:900;color:var(--ink);margin-top:6px}
.kc .h{font-size:12px;color:var(--mut);margin-top:4px}
.top2{display:flex;align-items:center;gap:10px;margin:0 0 14px}
.top2 a{text-decoration:none;background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:8px 14px;font-weight:800;font-size:13px;color:var(--ink)}
.top2 h1{font-size:20px;font-weight:900;margin:0;color:var(--ink)}
.ac{background:var(--card);border:1px solid var(--bd);border-radius:18px;padding:14px;margin-bottom:14px}
.ac h2{margin:0 0 10px;font-size:16px;font-weight:900}
.tb{width:100%;border-collapse:collapse;font-size:13px}
.tb th{text-align:right;color:var(--mut);font-weight:800;font-size:12px;padding:8px 6px;border-bottom:1px solid var(--bd)}
.tb td{padding:9px 6px;border-bottom:1px solid var(--bd);color:var(--ink);vertical-align:top}
.tb td.t{font-weight:700}
.bdg{display:inline-block;border-radius:99px;padding:2px 10px;font-size:11px;font-weight:800}
.bdg.g{background:#ECFDF5;color:#047857}.bdg.o{background:#FFF7ED;color:#C2410C}.bdg.b{background:#EFF6FF;color:#1D4ED8}
.ag{background:var(--card);border:1px solid var(--bd);border-radius:18px;padding:14px;margin-bottom:12px}
.ag .hd{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:8px}
.ag .hd b{font-size:16px;font-weight:900}
.ag .hd span{font-size:11px;color:var(--mut)}
.ag .two{display:grid;grid-template-columns:1fr;gap:8px}
@media(min-width:620px){.ag .two{grid-template-columns:1fr 1fr}}
.ag .bx2{border:1px solid var(--bd);border-radius:14px;padding:10px 12px;background:var(--bg)}
.ag .bx2 h4{margin:0 0 6px;font-size:12px;font-weight:900;color:var(--mut)}
.ag ul{margin:0;padding-inline-start:16px;font-size:12.5px;line-height:1.7;color:var(--ink)}
.ag .none{font-size:12px;color:var(--mut)}
</style>`;

function shell(host, who, title, inner) {
  const body = `<div class="aw">
  <div class="who"><span>مسجّل الدخول: ${esc(who.email)}</span>
    <form method="POST" action="/admin/logout"><button type="submit">خروج</button></form></div>
  ${inner}</div>${A_CSS}`;
  return page({ host, path: '/admin', title: title, description: 'لوحة تحكم الموقع', body, current: '', noFab: true });
}

function sectionHead(title) {
  return `<div class="top2"><a href="/admin">→ رجوع</a><h1>${esc(title)}</h1></div>`;
}

async function homePage(host, who) {
  const [articles, courses, agents] = await Promise.all([
    list('articles', ['title', 'status', 'isPublished', 'updatedAt'], { live: true }).catch(() => []),
    list('courses', ['title', 'isPublished', 'lessons'], { live: true }).catch(() => []),
    boardList('agentCards', ['name']),
  ]);
  const play = playData();
  const edu = eduData();
  const cards = [
    ['/admin/articles', articles.length, 'المقالات', 'كل المقالات وحالتها'],
    ['/admin/tools', play.tools.length, 'الأدوات', 'أدوات الموقع الجاهزة'],
    ['/admin/games', play.games.length, 'الألعاب', 'مكتبة الألعاب'],
    ['/admin/courses', courses.length, 'الكورسات', 'الكورسات ومحاضراتها'],
    ['/admin/agents', agents.length, 'الوكلاء', 'حالة كل وكيل ومشاكله'],
    ['/admin/education', edu.exams.length, 'التعليم', 'الاختبارات والمراجعات'],
  ].map(([h, n, l, sub]) => `<a class="kc" href="${h}"><div class="n">${n}</div><div class="l">${esc(l)}</div><div class="h">${esc(sub)}</div></a>`).join('');
  return shell(host, who, 'لوحة التحكم', `<div class="kg">${cards}</div>`);
}

async function articlesPage(host, who) {
  const articles = await list('articles', ['title', 'status', 'category', 'isPublished', 'updatedAt', 'createdAt'], { live: true }).catch(() => []);
  const rows = articles.slice().sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))).map((a) => {
    const live = a.isPublished !== false && a.status !== 'مسودة';
    return `<tr><td class="t">${esc(a.title || '(بدون عنوان)')}</td><td>${esc(a.category || '-')}</td>
    <td><span class="bdg ${live ? 'g' : 'o'}">${live ? 'منشور' : 'مسودة'}</span></td><td>${esc(fmt(a.updatedAt || a.createdAt))}</td></tr>`;
  }).join('');
  return shell(host, who, 'المقالات', `${sectionHead('المقالات')}<div class="ac">
  <table class="tb"><thead><tr><th>العنوان</th><th>التصنيف</th><th>الحالة</th><th>آخر تحديث</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="none">مفيش مقالات</td></tr>'}</tbody></table></div>`);
}

async function coursesPage(host, who) {
  const courses = await list('courses', ['title', 'isPublished', 'isHidden', 'hidden', 'lessons'], { live: true }).catch(() => []);
  const rows = courses.map((c) => {
    const hidden = c.isHidden === true || c.hidden === true || c.isPublished === false;
    const n = Array.isArray(c.lessons) ? c.lessons.length : 0;
    return `<tr><td class="t">${esc(c.title || '(بدون عنوان)')}</td><td>${n}</td>
    <td><span class="bdg ${hidden ? 'o' : 'g'}">${hidden ? 'مخفي' : 'ظاهر'}</span></td></tr>`;
  }).join('');
  return shell(host, who, 'الكورسات', `${sectionHead('الكورسات')}<div class="ac">
  <table class="tb"><thead><tr><th>الكورس</th><th>محاضرات</th><th>الحالة</th></tr></thead><tbody>${rows || '<tr><td colspan="3" class="none">مفيش كورسات</td></tr>'}</tbody></table></div>`);
}

function listPage(host, who, title, rows) {
  return shell(host, who, title, `${sectionHead(title)}<div class="ac"><table class="tb">
  <thead><tr><th>الاسم</th><th>التصنيف</th><th>الرابط</th></tr></thead><tbody>${rows}</tbody></table></div>`);
}

function toolsPage(host, who) {
  const play = playData();
  const rows = play.tools.map((t) => `<tr><td class="t">${esc(t.title)}</td><td>${esc(t.cat || '-')}</td>
  <td><a href="/tools/${esc(t.file)}" target="_blank" rel="noopener">فتح</a></td></tr>`).join('');
  return listPage(host, who, 'الأدوات', rows || '<tr><td colspan="3" class="none">مفيش أدوات</td></tr>');
}

function gamesPage(host, who) {
  const play = playData();
  const cats = {}; (play.cats || []).forEach((c) => { cats[c.id] = c.name; });
  const rows = play.games.map((g) => `<tr><td class="t">${esc(g.name)}</td><td>${esc(cats[g.cat] || '-')}</td>
  <td><a href="/games?game=${encodeURIComponent(g.id)}" target="_blank" rel="noopener">فتح</a></td></tr>`).join('');
  return listPage(host, who, 'الألعاب', rows || '<tr><td colspan="3" class="none">مفيش ألعاب</td></tr>');
}

function bullets(items) {
  const arr = (items || []).map((x) => {
    if (typeof x === 'string') return x;
    if (!x) return '';
    if (x.title) return String(x.title) + (Array.isArray(x.items) && x.items.length ? ': ' + x.items.join(' · ') : '');
    if (x.label) return String(x.label) + (x.value ? ': ' + String(x.value) : '');
    if (x.text) return String(x.text);
    if (x.name) return String(x.name);
    return '';
  }).filter(Boolean);
  if (!arr.length) return '<div class="none">مفيش</div>';
  return `<ul>${arr.slice(0, 8).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
}

async function agentsPage(host, who) {
  const cards = await boardList('agentCards', ['name', 'dept', 'role', 'status', 'issues', 'lastUpdate']);
  const rows = cards.slice().sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ar')).map((a) => {
    const st = Array.isArray(a.status) ? a.status : [];
    const is = Array.isArray(a.issues) ? a.issues : [];
    return `<div class="ag">
      <div class="hd"><b>${esc(a.name || a._id)}</b><span>${esc(a.dept || '')}${a.lastUpdate ? ' · آخر تحديث ' + esc(fmt(a.lastUpdate)) : ''}</span></div>
      <div class="two">
        <div class="bx2"><h4>كارت الحالة</h4>${bullets(st)}</div>
        <div class="bx2"><h4>كارت المشاكل</h4>${bullets(is)}</div>
      </div></div>`;
  }).join('');
  return shell(host, who, 'الوكلاء', `${sectionHead('الوكلاء (' + cards.length + ')')}${rows || '<div class="ac none">تعذر قراءة بيانات الوكلاء</div>'}`);
}

function eduData() {
  try {
    const fs = require('fs'), pathMod = require('path');
    const ex = JSON.parse(fs.readFileSync(pathMod.join(process.cwd(), 'server', 'data', 'exams.json'), 'utf8'));
    let reviews = [];
    try { reviews = JSON.parse(fs.readFileSync(pathMod.join(process.cwd(), 'api', '_lib', 'reviews.json'), 'utf8')); } catch (e) { reviews = []; }
    return { grades: ex.grades || [], subjects: ex.subjects || {}, exams: ex.exams || [], reviews: Array.isArray(reviews) ? reviews : [] };
  } catch (e) { return { grades: [], subjects: {}, exams: [], reviews: [] }; }
}

function educationPage(host, who) {
  const d = eduData();
  const gName = {}; d.grades.forEach((g) => { gName[g.slug] = g.name; });
  const gOrder = {}; d.grades.forEach((g, i) => { gOrder[g.slug] = i; });
  const subName = (k) => (d.subjects[k] && d.subjects[k].name) || k;
  const rows = d.exams.slice().sort((a, b) => (gOrder[a.grade] - gOrder[b.grade]) || String(a.subject).localeCompare(String(b.subject)) || (a.term - b.term)).map((e) => {
    return `<tr><td class="t">${esc(gName[e.grade] || e.grade)}</td><td>${esc(subName(e.subject))}</td>
    <td>${esc(String(e.term || ''))}</td><td>${esc(String(e.questions || ''))}</td><td>${esc(String(e.minutes || ''))}</td>
    <td><a href="/exams/${esc(e.grade)}" target="_blank" rel="noopener">فتح</a></td></tr>`;
  }).join('');
  const chips = `<div class="ac"><div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--mut)">
    <span class="bdg b">${d.exams.length} اختبار</span><span class="bdg b">${d.exams.length * 2} ملف اختبار</span>
    <span class="bdg b">${d.grades.length} صفوف</span><span class="bdg b">${d.reviews.length} تقييم مشتركين</span></div></div>`;
  const revs = d.reviews.length ? `<div class="ac"><h2>تقييمات المشتركين</h2><table class="tb">
    <thead><tr><th>الاسم</th><th>التقييم</th><th>مقتطف</th></tr></thead><tbody>${d.reviews.map((r) => `<tr><td class="t">${esc(r.name || '-')}</td>
    <td>${'★'.repeat(Number(r.stars) || 0)}</td><td>${esc(String(r.text || '').slice(0, 90))}…</td></tr>`).join('')}</tbody></table></div>` : '';
  return shell(host, who, 'التعليم', `${sectionHead('التعليم')}${chips}<div class="ac">
  <h2>الاختبارات</h2>
  <table class="tb"><thead><tr><th>الصف</th><th>المادة</th><th>الترم</th><th>أسئلة</th><th>دقائق</th><th>الرابط</th></tr></thead>
  <tbody>${rows || '<tr><td colspan="6" class="none">مفيش اختبارات</td></tr>'}</tbody></table></div>${revs}`);
}

const SECTIONS = { articles: articlesPage, courses: coursesPage, tools: toolsPage, games: gamesPage, agents: agentsPage, education: educationPage };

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
  const fn = SECTIONS[seg];
  const html = fn ? await fn(host, who) : await homePage(host, who);
  res.end(html);
};
