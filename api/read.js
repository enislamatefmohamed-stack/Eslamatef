// api/read.js
// Server-rendered, crawlable HTML pages for articles, courses and lessons.
// Same content as the Flutter app (read from Firestore), served as plain HTML
// to everyone (no user-agent switching). Routes (see vercel.json):
//   /read                      hub with real links to everything
//   /read/article/:id          one article
//   /read/course/:id           one course + lesson list
//   /read/lesson/:cid/:lid     one lesson
let SEO = { articles: {}, pages: {} };
try { SEO = require('../server/seo.json'); } catch (e) { /* no overrides file */ }
const seoArt = (id) => (SEO.articles && SEO.articles[id]) || {};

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

const PROJECT = process.env.FIREBASE_PROJECT_ID || 'eslam-atef-code-ai';
const KEY = process.env.FIREBASE_API_KEY || 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

const TOOLS = [
  ['codeai-audfix', 'تحسين الصوت'], ['codeai-b64', 'تشفير وفك Base64'],
  ['codeai-compress', 'ضغط وتصغير الصور'], ['codeai-converter', 'محوّل الملفات'],
  ['codeai-cycle', 'حاسبة الدورة الشهرية وأيام الخصوبة'], ['codeai-htmled', 'محرر HTML وCSS'],
  ['codeai-img2pdf', 'تحويل الصور لـ PDF'], ['codeai-pdf', 'دمج وتقسيم PDF'],
  ['codeai-pdfcomp', 'ضغط ملفات PDF'], ['codeai-pdfimg', 'استخراج الصور من PDF'],
  ['codeai-pdftext', 'استخراج النص من PDF'], ['codeai-pomo', 'مؤقت بومودورو'],
  ['codeai-pyexp', 'شرح كود بايثون سطر بسطر'], ['codeai-qr', 'مولّد QR Code'],
  ['codeai-recorder', 'مسجّل الصوت'], ['codeai-repeat', 'فاحص تكرار الكلمات'],
  ['codeai-sitemap', 'مولّد ملفات الـ SEO'], ['codeai-tclean', 'منظّف النصوص'],
];

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function val(f) {
  if (!f) return undefined;
  if ('stringValue' in f) return f.stringValue;
  if ('booleanValue' in f) return f.booleanValue;
  if ('integerValue' in f) return Number(f.integerValue);
  if ('arrayValue' in f) return (f.arrayValue.values || []).map(val);
  if ('mapValue' in f) return obj(f.mapValue.fields || {});
  return undefined;
}
function obj(fields) { const o = {}; for (const k in fields) o[k] = val(fields[k]); return o; }

// The build snapshot already holds every article, course and lesson, so these pages read the file
// and never touch Firestore: /read stays full even when the database quota is spent.
const SNAP = (() => { try { return require('../server/data/snapshot.json'); } catch (e) { return {}; } })();
async function list(col) {
  const rows = Array.isArray(SNAP[col]) ? SNAP[col] : null;
  if (rows) return rows.map((d) => ({ ...d }));
  const out = []; let token = '';
  for (let i = 0; i < 20; i++) {
    const url = `${BASE}/${col}?pageSize=100&key=${KEY}${token ? '&pageToken=' + encodeURIComponent(token) : ''}`;
    const r = await fetch(url);
    if (!r.ok) break;
    const j = await r.json();
    for (const d of j.documents || []) out.push({ ...obj(d.fields || {}), _id: d.name.split('/').pop(), _updated: d.updateTime });
    token = j.nextPageToken; if (!token) break;
  }
  return out;
}
const live = (x) => x.isPublished !== false && x.status !== 'مسودة' &&
  !(x.scheduledPublishDate && new Date(x.scheduledPublishDate) > new Date());

// Courses no longer offered on the platform: their Firestore records stay, but they are
// hidden from the crawlable pages so the site only lists the courses that are actually running.
const HIDDEN_COURSES = new Set(['03_scratch', '08_roblox_lua', '06_ai_agents']);

// Old course URLs whose course is no longer public must not 301 into a 404. Their lesson URLs
// go to the course list; every old course URL itself goes to /courses.
const LEGACY_COURSES = new Set(['03_scratch', '06_roblox', '08_roblox_lua', '06_ai_agents',
  '02_algorithms', '04_python', '05_ai_tools', '07_cybersecurity']);

// Pull title + body text out of a stored full HTML document.
function parseDoc(html) {
  html = html || '';
  const t = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1];
  const m = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  let body = m ? m[1] : html;
  body = body.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '').replace(/\son\w+="[^"]*"/gi, '')
    .replace(/javascript:/gi, '');
  // Mobile scroll performance: every article image in this pipeline is a 1672x941 PNG of about
  // 2 MB, and the stored article HTML gives them no dimensions and no lazy loading. That meant
  // ~9 MB of images fetched and decoded before the reader scrolled a single pixel, plus a layout
  // jump for every image as it decoded. Reserve the real aspect ratio and defer the ones below
  // the fold. CSS keeps height:auto, so a future image with a different ratio still renders
  // correctly; only the pre-load reservation would be approximate.
  let n = 0;
  body = body.replace(/<img\b([^>]*)>/gi, (m, a) => {
    let attrs = a;
    const first = n++ === 0;
    if (!/\bwidth=/i.test(attrs) || !/\bheight=/i.test(attrs)) attrs += ' width="1672" height="941"';
    if (!/\bloading=/i.test(attrs)) attrs += first ? ' loading="eager"' : ' loading="lazy"';
    if (!/\bdecoding=/i.test(attrs)) attrs += ' decoding="async"';
    if (first && !/\bfetchpriority=/i.test(attrs)) attrs += ' fetchpriority="high"';
    return `<img${attrs}>`;
  });
  const text = body.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return { title: t ? t.replace(/\s+/g, ' ').trim() : '', body, text };
}
const desc = (t) => esc((t || '').slice(0, 155));
const imgUrl = (p, host) => !p ? '' : /^https?:/.test(p) ? p : `https://${host}/${String(p).replace(/^\/+/, '')}`;

const CSS = `
:root{--p:#0284C7;--pl:#38BDF8;--cy:#00E5FF;--bg:#F8FAFC;--bd:#E2E8F0;--ink:#0F172A;--mut:#475569;--dk:#0B0F19}
*{box-sizing:border-box}html{scroll-behavior:smooth}
body{margin:0;font-family:Cairo,system-ui,"Segoe UI",Tahoma,sans-serif;background:var(--bg);color:var(--ink);line-height:1.9}
a{color:var(--p);text-decoration:none}a:hover{text-decoration:underline}
.top{position:sticky;top:0;z-index:10;background:#fff;border-bottom:1px solid var(--bd)}
.top .in{max-width:1100px;margin:0 auto;display:flex;align-items:center;gap:14px;padding:10px 16px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;color:var(--ink)!important;text-decoration:none!important}
.brand img{width:40px;height:40px;border-radius:10px;object-fit:cover}
.brand b{display:block;font-size:1rem;line-height:1.2;font-family:system-ui,sans-serif}.brand small{color:var(--cy);font-weight:700;font-size:.72rem;font-family:system-ui,sans-serif;text-shadow:0 0 1px #0891b2}
.nav{display:flex;gap:4px;flex:1;justify-content:center;flex-wrap:wrap}
.nav a{color:var(--mut);padding:6px 12px;border-radius:8px;font-weight:600;font-size:.95rem}.nav a:hover{background:#EFF6FF;color:var(--p);text-decoration:none}
.btn{display:inline-block;background:var(--p);color:#fff!important;padding:9px 20px;border-radius:12px;font-weight:700;text-decoration:none!important;border:0}
.btn.cy{background:var(--cy);color:var(--dk)!important;padding:13px 30px;font-size:1.05rem;box-shadow:0 0 22px rgba(0,229,255,.35)}
.btn.ol{background:transparent;border:1px solid rgba(0,229,255,.6);color:#fff!important;padding:12px 26px}
.hero{position:relative;color:#fff;text-align:center;padding:64px 16px 72px;background:#0B0F19 url(/assets/assets/images/hero_classroom.jpg) center/cover}
.hero:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,15,25,.78),rgba(11,15,25,.9))}
.hero>*{position:relative}.hero h1{font-size:clamp(1.7rem,5vw,3rem);line-height:1.5;margin:14px 0}.hero h1 em{font-style:normal;color:var(--cy)}
.hero p{max-width:720px;margin:0 auto 22px;color:#e2e8f0;font-size:1.05rem}
.pill{display:inline-block;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);padding:4px 16px;border-radius:99px;font-weight:700;font-size:.85rem}
.acts{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
.hero.sm{padding:40px 16px 44px}.hero.sm h1{font-size:clamp(1.4rem,4vw,2.1rem)}
.wrap{max-width:1100px;margin:0 auto;padding:28px 16px}
.wrap.n{max-width:820px}
h2.sec{font-size:1.5rem;margin:34px 0 14px;display:flex;align-items:center;gap:10px}h2.sec:before{content:"";width:5px;height:1.4em;background:var(--p);border-radius:4px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px}
.card{background:#fff;border:1px solid var(--bd);border-radius:16px;overflow:hidden;display:flex;flex-direction:column;color:var(--ink)!important;text-decoration:none!important;transition:.15s}
.card:hover{box-shadow:0 8px 24px rgba(2,132,199,.14);transform:translateY(-2px)}
.card img{width:100%;aspect-ratio:16/10;object-fit:cover;background:#E0F2FE}
.card .b{padding:14px 16px 16px}.card h3{margin:0 0 6px;font-size:1.02rem;line-height:1.6}.card p{margin:0;color:var(--mut);font-size:.88rem;line-height:1.7}
.tag{display:inline-block;background:#E0F2FE;color:#0369a1;border-radius:99px;padding:1px 12px;font-size:.75rem;font-weight:700;margin-bottom:6px}
.chips{display:flex;flex-wrap:wrap;gap:10px}.chip{background:#fff;border:1px solid var(--bd);border-radius:12px;padding:8px 16px;font-weight:600;color:var(--ink)!important}.chip:hover{border-color:var(--p);color:var(--p)!important;text-decoration:none}
.panel{background:#fff;border:1px solid var(--bd);border-radius:16px;padding:20px 22px;margin:16px 0}
.prose{font-size:1.05rem}.prose h2,.prose h3{margin:1.6em 0 .5em;line-height:1.5}.prose h2{border-right:4px solid var(--p);padding-right:12px}
.prose img{max-width:100%;height:auto;border-radius:12px}.prose pre{background:#0B0F19;color:#e2e8f0;padding:14px;border-radius:12px;overflow:auto;direction:ltr;text-align:left}
.prose table{border-collapse:collapse;width:100%;display:block;overflow:auto}.prose td,.prose th{border:1px solid var(--bd);padding:8px 10px}
.prose blockquote{margin:1em 0;padding:8px 16px;background:#F0F9FF;border-right:4px solid var(--pl);border-radius:8px}
.crumbs{font-size:.85rem;color:var(--mut);margin-bottom:10px}
.lessons{list-style:none;padding:0;margin:0;counter-reset:l}.lessons li{counter-increment:l;margin:8px 0}
.lessons a{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid var(--bd);border-radius:12px;padding:12px 14px;color:var(--ink)}
.lessons a:before{content:counter(l);min-width:32px;height:32px;border-radius:50%;background:#E0F2FE;color:#0369a1;font-weight:800;display:grid;place-items:center}
.cta{background:linear-gradient(135deg,#0284C7,#818CF8);color:#fff;border-radius:20px;padding:28px 20px;text-align:center;margin:36px 0}
.cta .btn{background:#fff;color:var(--p)!important}
footer{background:var(--dk);color:#cbd5e1;padding:26px 16px;text-align:center;font-size:.9rem;margin-top:30px}footer a{color:var(--pl);margin:0 10px}
.rel{grid-template-columns:repeat(3,1fr)}
.rel-card h3{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin:0 0 4px}
.rel-card img{aspect-ratio:16/9}
.rel-card .dt{margin:0;color:var(--mut);font-size:.8rem}
@media(max-width:900px){.rel{grid-template-columns:repeat(2,1fr)}}
@media(max-width:640px){.rel{grid-template-columns:1fr}}
@media(max-width:640px){.top .in{gap:8px}.nav{order:3;flex:0 0 100%;justify-content:flex-start;overflow:auto;flex-wrap:nowrap}.nav a{white-space:nowrap}.hero{padding:44px 14px 52px}}
`;

function page({ host, path, title, description, body, ld, image, hero, ogType }) {
  const url = `https://${host}${path}`;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${esc(url)}">
<meta name="theme-color" content="#0284C7">
<meta property="og:type" content="${ogType || 'website'}"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${description}"><meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image || `https://${host}/assets/assets/images/logo.jpeg`)}">
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" type="image/png" sizes="48x48" href="/favicon.png"><link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
<script src="/auth.js"></script>
<style>${CSS}</style></head><body>
<div class="top"><div class="in">
<a class="brand" href="/read"><img src="/assets/assets/images/logo.jpeg" alt="Eslam Atef Code &amp; AI" width="40" height="40"><span><b>Eslam Atef</b><small>Code &amp; AI</small></span></a>
<nav class="nav"><a href="/read#courses">الكورسات</a><a href="/read#articles">المقالات</a><a href="/read#games">الألعاب</a><a href="/read#tools">الأدوات</a></nav>
<span id="sub"></span><a class="btn" href="/" style="margin-inline-start:8px">فتح المنصة</a></div></div>
${hero || ''}
${body}
<footer><p><a href="/">المنصة التفاعلية</a><a href="/read">كل المحتوى</a><a href="https://www.youtube.com/@EslamAtefCodeAI" rel="noopener">يوتيوب</a><a href="https://t.me/EslamAtefAI" rel="noopener">تيليجرام</a><a href="https://facebook.com/EslamAtefCodeAI" rel="noopener">فيسبوك</a></p><p>Eslam Atef | Code &amp; AI - Think. Code. Build with AI.</p></footer></body></html>`;
}
const heroBlock = (h1, p, acts, sm) => `<section class="hero${sm ? ' sm' : ''}"><span class="pill">أكاديمية Eslam Atef | Code &amp; AI</span><h1>${h1}</h1>${p ? `<p>${p}</p>` : ''}<div class="acts">${acts || ''}</div></section>`;
const assetUrl = (p) => !p ? '' : /^https?:/.test(p) ? p : '/' + (String(p).startsWith('assets/') ? 'assets/' : '') + String(p).replace(/^\/+/, '');

// --- related articles (built from Firestore data at render time) ---
// Category names in the articles collection are not consistent: old documents carry typos
// and different hamza / yaa / taa-marbuta spellings, so normalise before comparing.
const normCat = (v) => String(v == null ? '' : v)
  .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
  .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
  .replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647')
  .replace(/\s+/g, ' ').trim().toLowerCase();
// Misspellings that exist in old documents, mapped onto the correct category.
const CAT_ALIAS = { 'الامن السبراني': 'الامن السيبراني', 'الامن الالكتروني': 'الامن السيبراني' };
const catKey = (v) => { const n = normCat(v); return CAT_ALIAS[n] || n; };
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const arDate = (v) => {
  const d = new Date(v);
  if (!v || isNaN(d.getTime())) return '';
  return `${d.getDate()} ${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};
const newestFirst = (x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || ''));
// Same category first, max 6. If fewer than 3, top up from the newest published articles in
// other categories. Never the current article, never a duplicate.
function relatedArticles(arts, current) {
  const key = catKey(current.category);
  if (!key) return [];
  const pool = arts.filter((y) => y._id !== current._id && live(y));
  const same = key ? pool.filter((y) => catKey(y.category) === key).sort(newestFirst) : [];
  const out = same.slice(0, 6);
  if (out.length < 3) {
    const seen = new Set(out.map((y) => y._id));
    for (const y of pool.slice().sort(newestFirst)) {
      if (out.length >= 3) break;
      if (seen.has(y._id)) continue;
      out.push(y); seen.add(y._id);
    }
  }
  return out;
}
const relatedBlock = (items) => {
  if (!items.length) return '';
  const cards = items.map((y) => {
    const im = y.imageUrl || y.image;
    const dt = arDate(y.createdAt);
    return `<a class="card rel-card" href="/read/article/${encodeURIComponent(y._id)}">` +
      (im ? `<img loading="lazy" decoding="async" width="1672" height="941" src="${esc(assetUrl(im))}" alt="${esc(y.title)}">` : '') +
      `<div class="b"><h3>${esc(y.title)}</h3>${dt ? `<p class="dt">${esc(dt)}</p>` : ''}</div></a>`;
  }).join('');
  return `<h2 class="sec">مقالات ذات صلة</h2><div class="grid rel">${cards}</div>`;
};

const CACHE = 'public, max-age=0, must-revalidate, s-maxage=600, stale-while-revalidate=60';
function send(res, code, html, cache) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cache || CACHE);
  res.end(webpRefs(html));
}

// One document, one URL. The clean paths are what the sitemap lists and what the
// canonical tags on those pages point at, so the /read/* duplicates 301 there.
function redirect(res, to) {
  res.statusCode = 301;
  res.setHeader('Location', to);
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400');
  res.end();
}

module.exports = async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'eslamatef-sepia.vercel.app';
  const parts = String(req.query.p || '').split('/').filter(Boolean).map(decodeURIComponent);
  const [kind, a, b] = parts;
  if (kind === 'article' && a) return redirect(res, `/blog/${encodeURIComponent(a)}`);
  if (kind === 'course' && a) return redirect(res, '/courses');
  if (kind === 'lesson' && a && b) return redirect(res, LEGACY_COURSES.has(a) ? '/courses' : `/courses/${encodeURIComponent(a)}/${encodeURIComponent(b)}`);
  try {
    if (!kind) {
      const [arts, courses] = await Promise.all([list('articles'), list('courses')]);
      const A = arts.filter(live).sort((x, y) => String(y.createdAt).localeCompare(String(x.createdAt)));
      const C = courses.filter(live).filter((c) => !HIDDEN_COURSES.has(c._id))
        .filter((c) => (c.lessons || []).some((l) => l && l.id && live(l))).sort((x, y) => String(x.number).localeCompare(String(y.number)));
      const cardC = (c) => `<a class="card" href="/courses/${encodeURIComponent(c._id)}">${c.image ? `<img loading="lazy" src="${esc(assetUrl(c.image))}" alt="${esc(c.title)}">` : ''}<div class="b">${c.category ? `<span class="tag">${esc(c.category)}</span>` : ''}<h3>${esc(c.title)}</h3><p>${esc((c.desc || '').slice(0, 110))}</p></div></a>`;
      const cardA = (x) => `<a class="card" href="/blog/${encodeURIComponent(x._id)}">${(x.imageUrl || x.image) ? `<img loading="lazy" decoding="async" width="1672" height="941" src="${esc(assetUrl(x.imageUrl || x.image))}" alt="${esc(x.title)}">` : ''}<div class="b">${x.category ? `<span class="tag">${esc(x.category)}</span>` : ''}<h3>${esc(x.title)}</h3></div></a>`;
      const hero = heroBlock('تعلّم البرمجة والذكاء الاصطناعي <em>خطوة بخطوة</em>', 'كورسات ومقالات وألعاب وأدوات مجانية للأطفال والمبتدئين، من أساسيات الحاسب والتفكير المنطقي إلى بايثون والذكاء الاصطناعي، مع م. إسلام عاطف.',
        '<a class="btn cy" href="/">ابدأ التعلّم في المنصة</a><a class="btn ol" href="#courses">استكشف الكورسات</a>');
      const body = `<main class="wrap">
<h2 class="sec" id="courses">الكورسات</h2><div class="grid">${C.map(cardC).join('')}</div>
<h2 class="sec" id="articles">المقالات</h2><div class="grid">${A.map(cardA).join('')}</div>
<h2 class="sec" id="games">الألعاب</h2><div class="chips"><a class="chip" href="/games/code-ai-games.html">مكتبة ألعاب الذكاء للأطفال</a></div>
<h2 class="sec" id="tools">الأدوات المجانية</h2><div class="chips">${TOOLS.map(([f, n]) => `<a class="chip" href="/tools/${f}.html">${esc(n)}</a>`).join('')}</div>
<div class="cta"><h2 style="margin:0 0 8px">جرّب المنصة التفاعلية</h2><p style="margin:0 0 14px">محاضرات فيديو واختبارات وتحديات يومية.</p><a class="btn" href="/">افتح المنصة</a></div></main>`;
      return send(res, 200, page({ host, path: '/read', title: 'منصة إسلام عاطف | كورسات ومقالات وألعاب وأدوات برمجة وذكاء اصطناعي',
        description: desc('كورسات ومقالات وألعاب وأدوات مجانية في البرمجة والذكاء الاصطناعي للأطفال والمبتدئين مع مستر إسلام عاطف.'), body, hero }));
    }
    if (kind === 'article' && a) {
      const arts = await list('articles');
      const x = arts.find((y) => y._id === a && live(y));
      if (!x) return send(res, 404, page({ host, path: req.url, title: 'غير موجود', description: '', body: '<main class="wrap n"><h1>الصفحة غير موجودة</h1><a class="btn" href="/read">كل المحتوى</a></main>' }), 'no-store');
      const d = parseDoc(x.content || x.htmlCode);
      const so = seoArt(a);
      const title = x.title || d.title;
      let related = [];
      try { related = relatedArticles(arts, x); } catch (e) { related = []; }
      const hero = heroBlock(esc(title), `${esc(x.category || '')} ${esc(String(x.createdAt || '').slice(0, 10))}`, `<a class="btn cy" href="/#/blog/${encodeURIComponent(a)}">اقرأه في المنصة التفاعلية</a>`, true);
      const body = `<main class="wrap n"><div class="crumbs"><a href="/read">الرئيسية</a> / <a href="/read#articles">المقالات</a></div><article class="panel prose">${d.body.replace(/<h1[\s\S]*?<\/h1>/i, '').replace(/<h1/gi, '<h2').replace(/<\/h1>/gi, '</h2>')}</article>
${relatedBlock(related)}</main>`;
      const image = imgUrl(x.imageUrl || x.image, host);
      return send(res, 200, page({ host, path: `/read/article/${encodeURIComponent(a)}`, title: so.t || `${title} | منصة إسلام عاطف`,
        description: so.d || desc(x.summary || d.text), body, image, hero, ogType: 'article',
        ld: { '@context': 'https://schema.org', '@type': 'Article', headline: title, inLanguage: 'ar', datePublished: x.createdAt, image: image || undefined, author: { '@type': 'Person', name: 'Eslam Atef' } } }), CACHE);
    }
    if ((kind === 'course' && a) || (kind === 'lesson' && a && b)) {
      const courses = await list('courses');
      const c = courses.find((y) => y._id === a && live(y) && !HIDDEN_COURSES.has(y._id)
        && (y.lessons || []).some((l) => l && l.id && live(l)));
      if (!c) return send(res, 404, page({ host, path: req.url, title: 'غير موجود', description: '', body: '<main class="wrap n"><h1>الصفحة غير موجودة</h1><a class="btn" href="/read">كل المحتوى</a></main>' }), 'no-store');
      const lessons = (c.lessons || []).filter((l) => l && l.id && live(l));
      const lessonLinks = lessons.map((l) => `<li><a href="/read/lesson/${encodeURIComponent(a)}/${encodeURIComponent(l.id)}">${esc(l.title)}</a></li>`).join('');
      if (kind === 'course') {
        const hero = heroBlock(esc(c.title), esc(c.desc || ''), `<a class="btn cy" href="/courses?course=${encodeURIComponent(a)}">افتح الكورس في المنصة</a>`, true);
        const body = `<main class="wrap n"><div class="crumbs"><a href="/read">الرئيسية</a> / <a href="/read#courses">الكورسات</a></div>
${c.duration ? `<p><span class="tag">${esc(c.duration)}</span></p>` : ''}
<h2 class="sec">المحاضرات</h2><ul class="lessons">${lessonLinks || '<li>قريبا</li>'}</ul></main>`;
        return send(res, 200, page({ host, path: `/read/course/${encodeURIComponent(a)}`, title: `${c.title} | منصة إسلام عاطف`, description: desc(c.desc), body, hero,
          ld: { '@context': 'https://schema.org', '@type': 'Course', name: c.title, description: c.desc, inLanguage: 'ar', isAccessibleForFree: true, provider: { '@type': 'Person', name: 'Eslam Atef' } } }));
      }
      const l = lessons.find((y) => y.id === b);
      if (!l) return send(res, 404, page({ host, path: req.url, title: 'غير موجود', description: '', body: '<h1>الدرس غير موجود</h1><a href="/read">كل المحتوى</a>' }), 'no-store');
      const d = parseDoc(l.content || l.htmlCode);
      const yt = l.youtubeUrl || l.videoUrl || '';
      const hero = heroBlock(esc(l.title), `من كورس: ${esc(c.title)}`, `<a class="btn cy" href="/courses?course=${encodeURIComponent(a)}&lesson=${encodeURIComponent(b)}">افتح الدرس في المنصة</a>`, true);
      const body = `<main class="wrap n"><div class="crumbs"><a href="/read">الرئيسية</a> / <a href="/read/course/${encodeURIComponent(a)}">${esc(c.title)}</a></div>
${yt ? `<p><a class="btn" href="${esc(yt)}" rel="noopener">شاهد الفيديو على يوتيوب</a></p>` : ''}<article class="panel prose">${d.body.replace(/<h1[\s\S]*?<\/h1>/i, '').replace(/<h1/gi, '<h2').replace(/<\/h1>/gi, '</h2>')}</article>
<h2 class="sec">باقي محاضرات الكورس</h2><ul class="lessons">${lessonLinks}</ul></main>`;
      return send(res, 200, page({ host, path: `/read/lesson/${encodeURIComponent(a)}/${encodeURIComponent(b)}`, title: `${l.title} | ${c.title}`, description: desc(d.text), body, hero,
        ld: { '@context': 'https://schema.org', '@type': 'LearningResource', name: l.title, inLanguage: 'ar', isPartOf: { '@type': 'Course', name: c.title } } }));
    }
    return send(res, 404, page({ host, path: req.url, title: 'غير موجود', description: '', body: '<main class="wrap n"><h1>الصفحة غير موجودة</h1><a class="btn" href="/read">كل المحتوى</a></main>' }), 'no-store');
  } catch (e) {
    return send(res, 500, '<!DOCTYPE html><meta charset="utf-8"><p>خطأ مؤقت، حاول لاحقا</p>', 'no-store');
  }
};

