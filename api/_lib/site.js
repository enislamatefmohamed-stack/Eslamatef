// api/_lib/site.js
// Shared pieces for the static (no Flutter) pages: Firestore reads, thumbnails, header, footer, CSS.
// Pages are plain HTML + one small deferred script. No framework, no app bundle.
const PROJECT = process.env.FIREBASE_PROJECT_ID || 'eslam-atef-code-ai';
const KEY = process.env.FIREBASE_API_KEY || 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function val(f) {
  if (!f) return undefined;
  if ('stringValue' in f) return f.stringValue;
  if ('booleanValue' in f) return f.booleanValue;
  if ('integerValue' in f) return Number(f.integerValue);
  if ('doubleValue' in f) return f.doubleValue;
  if ('arrayValue' in f) return (f.arrayValue.values || []).map(val);
  if ('mapValue' in f) return obj(f.mapValue.fields || {});
  return undefined;
}
function obj(fields) { const o = {}; for (const k in fields) o[k] = val(fields[k]); return o; }

// Public content comes from server/data/snapshot.json (written by scripts/snapshot.js at every
// build and on a schedule), so a page view costs zero Firestore reads. Firestore is only read live
// for something the snapshot does not hold, or when a caller passes { live: true } (the admin).
let SNAP = null;
try { SNAP = require('../../server/data/snapshot.json'); } catch (e) { SNAP = null; }
const pick = (d, fields) => { if (!fields || !fields.length) return d; const o = { _id: d._id, _updated: d._updated }; for (const f of fields) if (f in d) o[f] = d[f]; return o; };

// Reads a collection. `fields` limits what Firestore sends back (article bodies are ~100 KB each).
// New articles: when the snapshot is more than an hour old, the first request on an instance
// re-reads articles and courses once (about 35 reads) and keeps them in memory for the next hour.
// If Firestore is unavailable it keeps the snapshot it has, and tries again an hour later.
let lastTry = 0;
const SNAP_TTL = 6 * 3600e3; // 6 hours: the snapshot is rebuilt on every deploy, so a cold instance re-reads a few times a day at most
async function refreshSnap() {
  if (!SNAP || Date.now() - lastTry < SNAP_TTL || Date.now() - Date.parse(SNAP.generatedAt || 0) < SNAP_TTL) return;
  lastTry = Date.now();
  try {
    const next = { ...SNAP };
    for (const c of ['articles', 'courses']) {
      const rows = await Promise.race([listLive(c, null, true), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 5000))]);
      if (!rows || !rows.length) throw new Error('empty');
      next[c] = rows;
    }
    next.generatedAt = new Date().toISOString();
    SNAP = next;
  } catch (e) { /* keep the snapshot */ }
}
async function list(col, fields, opt) {
  await refreshSnap();
  if (SNAP && Array.isArray(SNAP[col]) && !(opt && opt.live)) return SNAP[col].map((d) => pick(d, fields));
  return listLive(col, fields);
}
// One document by id. Default: the snapshot first, one live read only when the id is not in it yet.
// { live: true } reads the document from Firestore and falls back to the snapshot if that fails, so
// an edit in the database shows on the page itself without waiting for a new snapshot or a deploy.
async function getDoc(col, id, opt) {
  const fromSnap = async () => {
    await refreshSnap();
    if (!SNAP || !Array.isArray(SNAP[col])) return null;
    return SNAP[col].find((x) => x._id === id) || null;
  };
  if (!(opt && opt.live)) { const d = await fromSnap(); if (d) return d; }
  try {
    const r = await fetch(`${BASE}/${col}/${encodeURIComponent(id)}?key=${KEY}`);
    if (r.ok) { const j = await r.json(); const o = obj(j.fields || {}); o._id = id; return o; }
    if (r.status === 404) return null;
  } catch (e) { /* Firestore unreachable: fall back to the snapshot below */ }
  return fromSnap();
}
async function listLive(col, fields, strict) {
  const out = []; let token = '';
  const mask = (fields || []).map((f) => `&mask.fieldPaths=${encodeURIComponent(f)}`).join('');
  for (let i = 0; i < 20; i++) {
    const url = `${BASE}/${col}?pageSize=300&key=${KEY}${mask}${token ? '&pageToken=' + encodeURIComponent(token) : ''}`;
    const r = await fetch(url);
    if (!r.ok) { if (strict) throw new Error('firestore ' + r.status); break; }
    const j = await r.json();
    for (const d of j.documents || []) out.push({ ...obj(d.fields || {}), _id: d.name.split('/').pop(), _updated: d.updateTime });
    token = j.nextPageToken; if (!token) break;
  }
  return out;
}
const live = (x) => x.isPublished !== false && x.status !== 'مسودة' &&
  !(x.scheduledPublishDate && new Date(x.scheduledPublishDate) > new Date());

// Small WebP copies of the big card images are made at build time (scripts/thumbs.js).
// Cards must never load the 2 MB originals.
function thumb(p) {
  if (!p) return '';
  let s = String(p).trim();
  if (/^https?:/i.test(s)) return s;
  s = s.replace(/^\/+/, '');
  if (s.startsWith('assets/assets/')) s = s.slice(7);
  if (!/\.(png|jpe?g|webp)$/i.test(s)) return '/' + s;
  return '/t/' + s.replace(/\.(png|jpe?g|webp)$/i, '.webp');
}
// The original, used as the fallback when a thumbnail does not exist yet.
function original(p) {
  if (!p) return '';
  let s = String(p).trim();
  if (/^https?:/i.test(s)) return s;
  s = s.replace(/^\/+/, '');
  if (s.startsWith('assets/images/')) s = 'assets/' + s;
  return '/' + s;
}

const CSS = `
:root{--p:#0284C7;--pl:#38BDF8;--cy:#00E5FF;--bg:#F8FAFC;--card:#fff;--bd:#E2E8F0;--ink:#0F172A;--mut:#64748B;--mut2:#475569;--dk:#070B14;--hov:#EFF6FF}
html[data-theme=dark]{--bg:#0B0F19;--card:#111827;--bd:#1F293D;--ink:#F9FAFB;--mut:#94A3B8;--mut2:#94A3B8;--hov:#162032}
[hidden]{display:none!important}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html{scroll-behavior:smooth}
body{margin:0;font-family:Cairo,system-ui,"Segoe UI",Tahoma,sans-serif;background:var(--bg);color:var(--ink);line-height:1.6;padding-bottom:calc(104px + env(safe-area-inset-bottom))}
body.nofab{padding-bottom:0}
a{color:inherit;text-decoration:none}
button{font-family:inherit;cursor:pointer}
svg{display:block}
.top{position:sticky;top:0;z-index:20;background:var(--card);border-bottom:1px solid var(--bd);height:72px}
.top .in{height:100%;max-width:1400px;margin:0 auto;display:flex;align-items:center;gap:6px;padding:0 10px}
.ib,.sub{flex:none}
.brand{display:flex;align-items:center;gap:10px;min-width:0;flex:0 1 auto}
.brand>span{min-width:0;overflow:hidden}
.brand img{width:40px;height:40px;border-radius:10px;object-fit:cover;flex:none}
.brand b{display:block;text-overflow:ellipsis;overflow:hidden;font-size:17px;font-weight:800;line-height:1.2;font-family:system-ui,sans-serif;white-space:nowrap}
.brand small{display:block;white-space:nowrap;font-size:11px;font-weight:700;color:var(--cy);font-family:system-ui,sans-serif}
.dnav{display:none;gap:4px;margin-inline-start:18px}
.dnav a{padding:8px 16px;border-radius:10px;font-weight:700;font-size:15px;color:var(--mut2)}
.dnav a:hover,.dnav a.on{background:var(--hov);color:var(--p)}
.sp{flex:1}
.ib{width:40px;height:40px;border-radius:50%;border:0;background:transparent;color:var(--ink);display:grid;place-items:center;position:relative}
.ib:hover{background:var(--hov)}
.sub{background:var(--p);color:#fff;border-radius:12px;padding:9px 16px;font-weight:800;font-size:14px;display:flex;gap:8px;align-items:center;white-space:nowrap}
.dot{position:absolute;top:8px;inset-inline-start:8px;width:9px;height:9px;border-radius:50%;background:#EF4444;display:none}
.soc{display:none;gap:8px}
.soc a{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:#fff}
.menu{display:grid}
@media(max-width:480px){.top .in{gap:2px;padding:0 6px}.brand{gap:7px}.brand img{width:34px;height:34px}.brand b{font-size:14px;overflow:visible}.brand small{font-size:10px}.sub{padding:7px 9px;font-size:12px;gap:5px}.sub svg{width:15px;height:15px}.ib{width:32px;height:32px}.ib svg{width:20px;height:20px}}
@media(max-width:350px){.sub span{display:none}.sub{padding:9px}.brand b{font-size:13px}}
@media(min-width:900px){.dnav{display:flex}.menu{display:none}.soc{display:flex}.top .in{padding:0 28px}}
.dr{position:fixed;inset:0;z-index:50;display:none}
.dr.open{display:block}
.dr .bk{position:absolute;inset:0;background:rgba(0,0,0,.45)}
.dr .pn{position:absolute;top:0;bottom:0;inset-inline-end:0;width:min(300px,82vw);background:var(--card);padding:14px 0;overflow:auto;box-shadow:-8px 0 30px rgba(0,0,0,.2)}
.dr .hd{display:flex;align-items:center;gap:10px;padding:6px 18px 14px;border-bottom:1px solid var(--bd);margin-bottom:6px}
.dr .hd img{width:40px;height:40px;border-radius:10px}
.dr a.it{display:flex;gap:14px;align-items:center;padding:12px 20px;font-weight:600;font-size:14px;color:var(--mut2)}
.dr a.it.on{color:var(--p);font-weight:800}
.dr a.it svg{color:#9CA3AF}.dr a.it.on svg{color:var(--p)}
.dr .ft{padding:14px 20px;color:var(--mut);font-size:12px;border-top:1px solid var(--bd);margin-top:8px}
.hero{position:relative;color:#fff;text-align:center;padding:64px 16px 72px;background:var(--dk)}
.hero picture,.hero img.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hero:before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(7,11,20,.92),rgba(15,23,42,.80) 50%,rgba(7,11,20,.96))}
.hero>.c{position:relative;z-index:2;max-width:900px;margin:0 auto}
.pill{display:inline-flex;gap:8px;align-items:center;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);padding:8px 18px;border-radius:99px;font-weight:700;font-size:12px}
.hero h1{font-size:28px;font-weight:900;line-height:1.35;margin:22px 0 16px}
.hero h1 em{font-style:normal;color:var(--cy);text-shadow:0 0 18px rgba(0,229,255,.45)}
.hero p{max-width:760px;margin:0 auto 30px;color:#cbd5e1;font-size:14px;line-height:1.75}
.acts{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}
.btn{display:inline-block;border-radius:14px;padding:14px 30px;font-weight:800;font-size:16px;border:1.5px solid var(--cy);transition:.15s}
.btn.cy{background:var(--cy);color:#070B14;box-shadow:0 0 22px rgba(0,229,255,.35)}.btn.cy:hover{background:var(--pl)}
.btn.ol{background:transparent;color:#fff;border-color:rgba(0,229,255,.5)}.btn.ol:hover{background:rgba(0,229,255,.12)}
@media(min-width:900px){.hero{padding:96px 16px 104px}.hero h1{font-size:48px}.hero p{font-size:17.5px}.pill{font-size:13.5px}}
.trust{max-width:1000px;margin:24px auto 0;padding:0 14px}
.trust .bx{background:var(--card);border:1px solid var(--bd);border-radius:24px;padding:22px 16px;display:grid;grid-template-columns:1fr;gap:20px;box-shadow:0 8px 28px rgba(15,23,42,.06)}
.m{text-align:center}.m svg{margin:0 auto;color:var(--cy)}
.m b{display:block;font-size:26px;font-weight:900;line-height:1.3;margin-top:6px}
.m span{display:block;font-size:12px;font-weight:600;color:var(--mut)}
@media(min-width:900px){.trust{margin-top:40px}.trust .bx{grid-template-columns:repeat(4,1fr);padding:28px 20px}}
.sec{max-width:1220px;margin:40px auto 0;padding:0 14px;text-align:center}
@media(min-width:900px){.sec{margin-top:70px;padding:0 32px}}
.tag{display:inline-block;background:rgba(0,229,255,.1);border:1px solid rgba(0,229,255,.3);color:#0891b2;border-radius:30px;padding:6px 14px;font-size:12.5px;font-weight:800}
html[data-theme=dark] .tag{color:var(--cy)}
.sec h2{font-size:22px;font-weight:900;margin:14px 0 8px;line-height:1.5}
.sec .sb{max-width:720px;margin:0 auto;color:var(--mut);font-size:13.5px;line-height:1.7}
@media(min-width:900px){.sec h2{font-size:32px}.sec .sb{font-size:15.5px}}
.bar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:18px 0 12px;flex-wrap:wrap}
.all{display:inline-flex;gap:8px;align-items:center;border:1px solid;border-radius:10px;padding:9px 14px;font-weight:800;font-size:13px;background:transparent}
.all.g{color:#10B981;border-color:rgba(16,185,129,.5)}.all.c{color:#0891b2;border-color:rgba(0,229,255,.5)}
.arr{display:flex;gap:6px}
.arr button{width:34px;height:34px;border-radius:50%;border:1px solid var(--bd);background:var(--card);color:var(--ink);display:grid;place-items:center}
.sl{display:flex;gap:18px;overflow-x:auto;scrollbar-width:none;padding:6px 2px 14px;direction:rtl;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch;text-align:right}
.sl::-webkit-scrollbar{display:none}
.cd{flex:none;width:280px;scroll-snap-align:start;border-radius:18px;background:var(--card);border:1.2px solid var(--bd);overflow:hidden;display:flex;flex-direction:column;height:310px;box-shadow:0 6px 14px rgba(15,23,42,.06);transition:.15s}
.cd:hover{transform:translateY(-3px)}
@media(min-width:900px){.cd{width:310px}}
.cd .im{position:relative;height:145px;background:#E0F2FE;flex:none}
.cd .im img{width:100%;height:100%;object-fit:cover}
.cd .im:after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.65),transparent 60%)}
.cd .bd{position:absolute;top:10px;inset-inline-start:10px;z-index:2;background:rgba(0,0,0,.75);color:#fff;border:1px solid;border-radius:20px;padding:4px 10px;font-size:11px;font-weight:800}
.cd .ic{position:absolute;bottom:-14px;inset-inline-end:12px;z-index:3;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;color:#fff}
.cd .tx{padding:14px;display:flex;flex-direction:column;flex:1;min-height:0}
.cd h3{margin:0;font-size:14px;font-weight:800;line-height:1.35;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.cd .st{margin-top:4px;font-size:11.5px;color:var(--mut);display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
.cd .go{margin-top:auto;font-size:12px;font-weight:800}
.rv{display:grid;grid-template-columns:1fr;gap:20px;margin-top:30px;text-align:right}
@media(min-width:650px){.rv{grid-template-columns:repeat(2,1fr)}}
@media(min-width:1000px){.rv{grid-template-columns:repeat(3,1fr)}}
.rc{background:var(--card);border:1px solid var(--bd);border-radius:20px;padding:22px;display:flex;flex-direction:column;transition:.15s}
.rc:hover{border-color:var(--cy);box-shadow:0 0 18px rgba(0,229,255,.18)}
.rc .tp{display:flex;justify-content:space-between;align-items:center}
.stars{color:#F59E0B;letter-spacing:2px;font-size:18px}
.rc .q{color:var(--cy);font-size:34px;line-height:1;font-weight:900}
.rc p{margin:12px 0 6px;font-size:14px;line-height:1.75;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.rc p.open{-webkit-line-clamp:unset;display:block}
.rm{align-self:flex-start;border:0;background:none;color:var(--p);font-weight:800;font-size:12px;padding:0 0 10px}
.rc .who{margin-top:auto;border-top:1px solid var(--bd);padding-top:14px;display:flex;gap:12px;align-items:center}
.rc .av{flex:none;width:44px;height:44px;border-radius:50%;color:#fff;font-weight:800;display:grid;place-items:center}
.rc .who b{display:block;font-size:14px;font-weight:800;line-height:1.3}
.rc .who div span{display:block;font-size:12px;color:var(--mut)}
.cnt{margin-top:28px;font-weight:700;color:var(--mut2);font-size:14px;display:flex;gap:8px;justify-content:center;align-items:center}
.more{margin-top:16px;background:var(--cy);color:#070B14;border:0;border-radius:14px;padding:13px 28px;font-weight:800;font-size:15px;box-shadow:0 0 22px rgba(0,229,255,.35)}
.faq{max-width:900px}
.fq{margin:0 0 14px;background:var(--card);border:1px solid var(--bd);border-radius:16px;text-align:right;overflow:hidden}
.fq[open]{border:1.8px solid var(--cy)}
.fq summary{list-style:none;cursor:pointer;padding:14px 20px;font-weight:800;font-size:14.5px;display:flex;justify-content:space-between;gap:14px;align-items:center}
.fq summary::-webkit-details-marker{display:none}
.fq summary:after{content:"+";font-size:22px;color:var(--mut);flex:none}
.fq[open] summary:after{content:"\\2212";color:var(--cy)}
.fq div{padding:0 20px 20px;color:var(--mut2);font-size:13.5px;line-height:1.75}
@media(min-width:900px){.fq summary{font-size:16px}.fq div{font-size:14.5px}}
.fab{position:fixed;bottom:16px;inset-inline-end:16px;z-index:15;width:52px;height:52px;border-radius:50%;background:#25D366;color:#fff;display:grid;place-items:center;box-shadow:0 6px 20px rgba(37,211,102,.45);transition:opacity .22s ease,transform .22s ease}
.fab.off{opacity:0;transform:translateY(16px) scale(.85);pointer-events:none}
.foot{margin-top:40px;background:var(--card);border-top:1px solid var(--bd);padding:36px 20px 26px}
.foot .in{max-width:1200px;margin:0 auto;display:flex;flex-direction:column;align-items:center;gap:18px;text-align:center}
.foot .lk{display:flex;flex-wrap:wrap;gap:6px 22px;justify-content:center}
.foot .lk a{font-weight:700;font-size:14px;color:var(--mut2)}.foot .lk a:hover{color:var(--p)}
.foot .cp{font-size:12.5px;color:var(--mut)}
.foot .soc{display:flex}
@media(min-width:900px){.foot{margin-top:60px}.foot .in{flex-direction:row;justify-content:space-between;flex-wrap:wrap}}
.np{position:fixed;inset:0;z-index:60;display:none;place-items:center;background:rgba(0,0,0,.5);padding:16px}
.np.open{display:grid}
.np .bx{background:var(--card);border-radius:20px;padding:22px;width:min(520px,100%);max-height:80vh;overflow:auto}
.np h4{margin:0 0 12px;font-size:16px;font-weight:800}
.np .nt{border:1px solid var(--bd);border-radius:12px;padding:12px;margin-top:10px;font-size:13px}
.np .nt b{display:block;font-size:14px}
/* The exams link joins the desktop nav only where there is room for a sixth item. */
.dnav a[href="/exams"]{display:none}
@media(min-width:1180px){.dnav a[href="/exams"]{display:block}}
`;

const ICON = {
  menu: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  moon: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  sun: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  bell: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  user: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
  wa: '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M20.5 3.5A11.8 11.8 0 0 0 12 0C5.4 0 0 5.4 0 12c0 2.1.6 4.2 1.6 6L0 24l6.2-1.6A12 12 0 0 0 12 24c6.6 0 12-5.4 12-12 0-3.2-1.2-6.2-3.5-8.5zM12 21.9c-1.8 0-3.6-.5-5.2-1.4l-.4-.2-3.700 1 1-3.600-.2-.4A9.900 9.900 0 0 1 2.100 12C2.100 6.500 6.500 2.100 12 2.100c2.600 0 5.100 1 7 2.900a9.800 9.800 0 0 1 2.900 7c0 5.500-4.400 9.900-9.900 9.900zm5.400-7.400c-.3-.1-1.800-.9-2-1s-.5-.1-.7.100-.8 1-1 1.200-.4.200-.7.100a8 8 0 0 1-4-3.500c-.3-.5.300-.5.900-1.600.1-.2 0-.4 0-.5l-.9-2.200c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.100-.8.400s-1 1-1 2.500 1.100 2.900 1.200 3.100 2.100 3.200 5.100 4.500c1.900.8 2.600.9 3.500.8.600-.1 1.800-.7 2-1.400s.3-1.300.2-1.400-.3-.2-.6-.3z"/></svg>',
  school: '<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 1 9l11 6 9-4.900V17h2V9L12 3zM5 13.200v4L12 21l7-3.800v-4L12 17l-7-3.800z"/></svg>',
  video: '<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M17 10.500V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.500l4 4v-11l-4 4z"/></svg>',
  bot: '<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M20 9V7a2 2 0 0 0-2-2h-3a3 3 0 0 0-6 0H6a2 2 0 0 0-2 2v2a2 2 0 0 0-2 2v2a2 2 0 0 0 2 2v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2zM9 14.500a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zm6 0a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3z"/></svg>',
  shield: '<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1 3 5v6c0 5.500 3.800 10.700 9 12 5.200-1.300 9-6.500 9-12V5l-9-4zm-1.500 15.500-4-4 1.400-1.400 2.600 2.600 5.600-5.600 1.400 1.400-7 7z"/></svg>',
  verified: '<svg width="16" height="16" viewBox="0 0 24 24" fill="#00E5FF"><path d="m23 12-2.400-2.800.3-3.700-3.600-.8L15.400 1 12 2.500 8.600 1 6.700 4.700l-3.600.8.300 3.700L1 12l2.400 2.800-.3 3.700 3.600.8L8.600 23l3.400-1.500 3.400 1.500 1.900-3.700 3.600-.8-.3-3.700L23 12zm-12.100 4.200-3.500-3.500 1.400-1.400 2.100 2.100 5.100-5.100 1.400 1.400-6.500 6.500z"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>',
  article: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>',
  game: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M21 6H3a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1zm-10 7H9v2H7v-2H5v-2h2V9h2v2h2v2zm4.500 2a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zm3-3a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3z"/></svg>',
  tool: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M22.700 19 13.600 9.900a5.500 5.500 0 0 0-7.400-6.700l3.500 3.500-2.800 2.800L3.400 6a5.500 5.500 0 0 0 6.700 7.400l9.100 9.100 3.500-3.500z"/></svg>',
  quiz: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 2h6v3H9zM8 11l2 2 4-4M8 17h8"/></svg>',
  info: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01" stroke-linecap="round"/></svg>',
  policy: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1 3 5v6c0 5.500 3.800 10.700 9 12 5.200-1.300 9-6.500 9-12V5l-9-4z"/></svg>',
  support: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1a9 9 0 0 0-9 9v7a3 3 0 0 0 3 3h3v-8H5v-2a7 7 0 0 1 14 0v2h-4v8h4v1h-6v2h6a3 3 0 0 0 3-3V10a9 9 0 0 0-9-9z"/></svg>',
  app: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M17 1H7a2 2 0 0 0-2 2v18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2zm-5 21a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4zM17 18H7V4h10v14z"/></svg>',
  play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-2 14.500v-9l7 4.500-7 4.500z"/></svg>',
  book: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM9 4h2v5l-1-.8L9 9V4z"/></svg>',
  hat: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 1 9l11 6 9-4.900V17h2V9L12 3zM5 13.200v4L12 21l7-3.800v-4L12 17l-7-3.800z"/></svg>',
  fb: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M14 8V6c0-.900.200-1 1-1h2V1.500h-3c-3 0-4 2-4 4V8H7v3.500h3V22h4V11.500h2.800L17.500 8H14z"/></svg>',
  yt: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.200a3 3 0 0 0-2.100-2.100C19 4.600 12 4.600 12 4.600s-7 0-8.900.5A3 3 0 0 0 1 7.200C.5 9.100.5 12 .5 12s0 2.900.5 4.800a3 3 0 0 0 2.100 2.100c1.900.5 8.900.5 8.900.5s7 0 8.900-.5a3 3 0 0 0 2.100-2.100c.5-1.900.5-4.800.5-4.800s0-2.900-.5-4.800zM9.800 15.500v-7l6 3.500-6 3.500z"/></svg>',
  tg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M22 3 2 11l5.500 2L19 6l-9 8.500V20l3.200-3 4.300 3.200L22 3z"/></svg>',
};

const SOCIAL = [
  ['https://facebook.com/EslamAtefCodeAI', '#1877F2', ICON.fb, 'فيسبوك'],
  ['https://www.youtube.com/@EslamAtefCodeAI', '#FF0000', ICON.yt, 'يوتيوب'],
  ['https://t.me/EslamAtefAI', '#229ED9', ICON.tg, 'تليجرام'],
];
const socials = () => `<div class="soc">${SOCIAL.map(([u, c, i, t]) => `<a href="${u}" target="_blank" rel="noopener" style="background:${c}" aria-label="${t}" title="${t}">${i}</a>`).join('')}</div>`;

const NAV = [['الكورسات', '/courses'], ['المقالات', '/blog'], ['تعليم', '/exams'], ['الألعاب', '/games'], ['الأدوات', '/tools'], ['التطبيق', '/app']];
const DRAWER = [['الرئيسية', '/', ICON.home], ['الكورسات', '/courses', ICON.school], ['المقالات', '/blog', ICON.article],
  ['تعليم', '/exams', ICON.quiz],
  ['الألعاب', '/games', ICON.game], ['الأدوات', '/tools', ICON.tool], ['التطبيق', '/app', ICON.app], ['من نحن', '/about', ICON.info],
  ['سياسة الاستخدام', '/privacy', ICON.policy], ['تواصل معنا', '/contact', ICON.support]];
const FOOT = [['الكورسات', '/courses'], ['المقالات', '/blog'], ['تعليم', '/exams'], ['المناهج', '/curricula'], ['الدروس', '/lessons'], ['التحدي', '/challenge'], ['اختبار سريع', '/quiz'], ['الألعاب', '/games'], ['الأدوات', '/tools'], ['التطبيق', '/app'], ['من نحن', '/about'], ['سياسة الاستخدام', '/privacy'], ['تواصل معنا', '/contact']];

function header(current, hideAccount) {
  return `<header class="top"><div class="in">
<a class="brand" href="/"><img src="/t/assets/images/logo.webp" onerror="this.onerror=null;this.src='/assets/assets/images/logo.jpeg'" alt="Eslam Atef Code &amp; AI" width="40" height="40"><span><b>Eslam Atef</b><small>Code &amp; AI</small></span></a>
<nav class="dnav" aria-label="القائمة">${NAV.map(([t, h]) => `<a href="${h}"${current === h ? ' class="on"' : ''}>${t}</a>`).join('')}</nav>
<span class="sp"></span>
${socials()}
<button class="ib" id="nbtn" aria-label="الإشعارات">${ICON.bell}<i class="dot" id="ndot"></i></button>
<button class="ib" id="tbtn" aria-label="تبديل الوضع الليلي">${ICON.moon}</button>
${hideAccount ? '' : `<a class="sub" href="/profile" id="sub">${ICON.user}<span>تسجيل الدخول</span></a>`}
<button class="ib menu" id="mbtn" aria-label="القائمة">${ICON.menu}</button>
</div></header>
<div class="dr" id="dr"><div class="bk" id="dbk"></div><aside class="pn"><div class="hd"><img src="/t/assets/images/logo.webp" onerror="this.onerror=null;this.src='/assets/assets/images/logo.jpeg'" alt="" width="40" height="40"><span><b style="font-family:system-ui;font-weight:800;display:block">Eslam Atef</b><small style="color:var(--cy);font-weight:700;font-size:11px">Code &amp; AI</small></span></div>
${DRAWER.map(([t, h, i]) => `<a class="it${current === h ? ' on' : ''}" href="${h}">${i}<span>${t}</span></a>`).join('')}
<div style="padding:10px 20px">${socials().replace('class="soc"', 'class="soc" style="display:flex"')}</div>
<div class="ft">جميع الحقوق محفوظة © 2027 Eslam Atef | Code &amp; AI</div></aside></div>
<div class="np" id="np"><div class="bx"><h4>مركز الإشعارات والتنبيهات</h4><div id="nl"></div></div></div>`;
}
function footer() {
  return `<footer class="foot"><div class="in">
<a class="brand" href="/"><img src="/t/assets/images/logo.webp" onerror="this.onerror=null;this.src='/assets/assets/images/logo.jpeg'" alt="" width="40" height="40" loading="lazy"><span><b>Eslam Atef</b><small>Code &amp; AI</small></span></a>
<nav class="lk" aria-label="روابط التذييل">${FOOT.map(([t, h]) => `<a href="${h}">${t}</a>`).join('')}</nav>
${socials()}
<div class="cp" style="width:100%">جميع الحقوق محفوظة © 2027 Eslam Atef | Code &amp; AI</div></div></footer>`;
}
const waLink = (msg) => `https://wa.me/201100665674?text=${encodeURIComponent(msg)}`;
const fab = () => `<a class="fab" href="${waLink('السلام عليكم م. إسلام، أرغب في الاستفسار عن كورسات أكاديمية Eslam Atef | Code & AI.')}" target="_blank" rel="noopener" aria-label="واتساب">${ICON.wa}</a>`;

// Theme + header behaviour. Tiny, deferred, no dependencies.
const JS = `(function(){var d=document,h=d.documentElement,$=function(i){return d.getElementById(i)};
var SUN='${ICON.sun.replace(/'/g, "\\'")}',MOON='${ICON.moon.replace(/'/g, "\\'")}';
function paint(){$('tbtn').innerHTML=h.getAttribute('data-theme')==='dark'?SUN:MOON}
paint();$('tbtn').onclick=function(){var n=h.getAttribute('data-theme')==='dark'?'light':'dark';h.setAttribute('data-theme',n);try{localStorage.setItem('theme',n)}catch(e){}paint()};
var dr=$('dr');$('mbtn').onclick=function(){dr.classList.add('open')};$('dbk').onclick=function(){dr.classList.remove('open')};
var np=$('np');np.onclick=function(e){if(e.target===np)np.classList.remove('open')};
var loaded=false;$('nbtn').onclick=function(){np.classList.add('open');if(loaded)return;loaded=true;
fetch('/notifications.json').then(function(r){return r.json()}).then(function(j){
var out=[];(j.documents||[]).forEach(function(x){var f=x.fields||{},g=function(k){return f[k]&&f[k].stringValue||''};var t=(g('target')||'all').toLowerCase();if(t!=='all'&&t!=='')return;out.push({t:g('title')||'إشعار',b:g('body'),s:g('sender')||'إدارة الأكاديمية',c:g('createdAt')})});
out.sort(function(a,b){return b.c.localeCompare(a.c)});
var el=$('nl');if(!out.length){el.innerHTML='<p style="color:var(--mut);text-align:center;margin:18px 0">لا توجد إشعارات جديدة حالياً</p>';return}
el.innerHTML='';out.forEach(function(n){var b=d.createElement('div');b.className='nt';var t=d.createElement('b');t.textContent=n.t;var p=d.createElement('div');p.textContent=n.b.replace(/<[^>]+>/g,' ');var s=d.createElement('small');s.style.color='var(--mut)';s.textContent='من: '+n.s;b.appendChild(t);b.appendChild(p);b.appendChild(s);el.appendChild(b)})}).catch(function(){$('nl').textContent='تعذر تحميل الإشعارات'})};
var fb=d.querySelector('.fab');if(fb){var ft;addEventListener('scroll',function(){fb.classList.add('off');clearTimeout(ft);ft=setTimeout(function(){if(!fb.dataset.ft)fb.classList.remove('off')},420)},{passive:true});var fo=d.querySelector('.foot');if(fo&&'IntersectionObserver' in window){new IntersectionObserver(function(es){fb.dataset.ft=es[0].isIntersecting?'1':'';fb.classList.toggle('off',es[0].isIntersecting)},{rootMargin:'0px 0px -10% 0px'}).observe(fo)}}
})();`;

const CACHE = 'public, max-age=0, must-revalidate, s-maxage=600, stale-while-revalidate=60';
// Pages that read their document live use a short edge cache so an edit reaches visitors in about a minute.
const SHORT_CACHE = 'public, max-age=0, must-revalidate, s-maxage=60, stale-while-revalidate=240';

function page({ host, path, title, description, body, current, ld, image, preload, extraJs, noFab, noindex }) {
  const url = `https://${host}${path}`;
  // /admin loads the Firebase SDK itself for the staff sign-in; loading the site-wide
  // session script there would initialise a second app and fight over the popup.
  const admin = String(path).startsWith('/admin');
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=5">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">
<link rel="canonical" href="${esc(url)}">
<meta name="google-site-verification" content="googleaddb405a7a55dda6">
<meta name="theme-color" content="#0284C7">
<meta property="og:type" content="website"><meta property="og:site_name" content="Eslam Atef | Code & AI"><meta property="og:locale" content="ar_EG">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image || `https://${host}/assets/assets/images/logo.jpeg`)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" type="image/png" sizes="48x48" href="/favicon.png"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.json">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap">
${preload || ''}
${admin ? '' : '<script src="/auth.js"></script>'}
<script>try{var t=localStorage.getItem('theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>
${admin ? '' : '<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXCBZ6JMDH"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag(\'js\',new Date());gtag(\'config\',\'G-XXCBZ6JMDH\');</script>'}
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
<style>${CSS}</style></head><body${noFab ? ' class="nofab"' : ''}>
${header(current, admin)}
${body}
${footer()}
${noFab ? '' : fab()}
<script>${JS}${extraJs || ''}</script>
</body></html>`;
}

// Every image in the site was converted from PNG to WebP. Article HTML still comes
// live from Firestore with the old .png paths, so every rendered page has its image
// paths pointed at the .webp file before it goes out. Two files are still PNG: one
// original is truncated and one WebP came out bigger than the PNG.
const PNG_KEEP = new Set(['images/articles/37/4.png', 'images/articles/47/2.png']);
const PNG_TOKEN = /[^\s"'`()<>,[\]{}=|;\\]+/g;
const PNG_MATCH = /[^\s"'`()<>,[\]{}=|;\\]*\.png/gi;
const pngFix = (m) => {
  if (!/(^|\/)images\//.test(m)) return m;
  if (PNG_KEEP.has(m.replace(/^\/+/, ''))) return m;
  return m.replace(/\.png$/i, '.webp');
};
function webpRefs(html) {
  const s = String(html);
  if (s.toLowerCase().indexOf('.png') === -1) return s;
  return s.replace(PNG_TOKEN, (tok) => (tok.toLowerCase().indexOf('.png') === -1 ? tok : tok.replace(PNG_MATCH, pngFix)));
}

function send(res, code, html, cache) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cache || CACHE);
  res.end(webpRefs(html));
}

module.exports = { esc, list, getDoc, live, thumb, original, page, send, ICON, CACHE, SHORT_CACHE, waLink, PROJECT, KEY, webpRefs };
