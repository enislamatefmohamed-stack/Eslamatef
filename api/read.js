// api/read.js
// Server-rendered, crawlable HTML pages for articles, courses and lessons.
// Same content as the Flutter app (read from Firestore), served as plain HTML
// to everyone (no user-agent switching). Routes (see vercel.json):
//   /read                      hub with real links to everything
//   /read/article/:id          one article
//   /read/course/:id           one course + lesson list
//   /read/lesson/:cid/:lid     one lesson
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

async function list(col) {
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

// Pull title + body text out of a stored full HTML document.
function parseDoc(html) {
  html = html || '';
  const t = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1];
  const m = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  let body = m ? m[1] : html;
  body = body.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '').replace(/\son\w+="[^"]*"/gi, '')
    .replace(/javascript:/gi, '');
  const text = body.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return { title: t ? t.replace(/\s+/g, ' ').trim() : '', body, text };
}
const desc = (t) => esc((t || '').slice(0, 155));
const imgUrl = (p, host) => !p ? '' : /^https?:/.test(p) ? p : `https://${host}/${String(p).replace(/^\/+/, '')}`;

function page({ host, path, title, description, body, ld, image }) {
  const url = `https://${host}${path}`;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${description}"><meta property="og:url" content="${esc(url)}">
${image ? `<meta property="og:image" content="${esc(image)}">` : ''}
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}
<style>body{margin:0;font-family:system-ui,"Segoe UI",Tahoma,sans-serif;background:#fff;color:#1e293b;line-height:1.9}
header,footer{background:#0b1220;color:#fff;padding:14px 20px}header a,footer a{color:#7dd3fc;margin:0 10px;text-decoration:none}
main{max-width:860px;margin:0 auto;padding:20px}h1{font-size:1.7rem;line-height:1.4}a{color:#0369a1}
.app{display:inline-block;background:#0369a1;color:#fff;padding:8px 16px;border-radius:8px;text-decoration:none;margin:10px 0}
img{max-width:100%;height:auto}li{margin:6px 0}</style></head><body>
<header><a href="/read">منصة إسلام عاطف | Code &amp; AI</a><a href="/read#courses">الكورسات</a><a href="/read#articles">المقالات</a><a href="/read#games">الألعاب</a><a href="/read#tools">الأدوات</a></header>
<main>${body}</main>
<footer><a href="/">فتح المنصة التفاعلية</a><a href="/read">كل المحتوى</a></footer></body></html>`;
}

function send(res, code, html, cache) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.end(html);
}

module.exports = async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'eslamatef-sepia.vercel.app';
  const parts = String(req.query.p || '').split('/').filter(Boolean).map(decodeURIComponent);
  const [kind, a, b] = parts;
  try {
    if (!kind) {
      const [arts, courses] = await Promise.all([list('articles'), list('courses')]);
      const A = arts.filter(live).sort((x, y) => String(y.createdAt).localeCompare(String(x.createdAt)));
      const C = courses.filter(live).sort((x, y) => String(x.number).localeCompare(String(y.number)));
      const body = `<h1>منصة إسلام عاطف | تعليم البرمجة والذكاء الاصطناعي</h1>
<p>كورسات ومقالات وألعاب وأدوات مجانية في البرمجة والذكاء الاصطناعي للأطفال والمبتدئين مع مستر إسلام عاطف.</p>
<a class="app" href="/">افتح المنصة التفاعلية</a>
<h2 id="courses">الكورسات</h2><ul>${C.map((c) => `<li><a href="/read/course/${encodeURIComponent(c._id)}">${esc(c.title)}</a> - ${esc(c.desc || '').slice(0, 120)}</li>`).join('')}</ul>
<h2 id="articles">المقالات</h2><ul>${A.map((x) => `<li><a href="/read/article/${encodeURIComponent(x._id)}">${esc(x.title)}</a></li>`).join('')}</ul>
<h2 id="games">الألعاب</h2><ul><li><a href="/games/code-ai-games.html">مكتبة ألعاب الذكاء للأطفال</a></li></ul>
<h2 id="tools">الأدوات</h2><ul>${TOOLS.map(([f, n]) => `<li><a href="/tools/${f}.html">${esc(n)}</a></li>`).join('')}</ul>`;
      return send(res, 200, page({ host, path: '/read', title: 'منصة إسلام عاطف | كورسات ومقالات وألعاب وأدوات برمجة وذكاء اصطناعي',
        description: desc('كورسات ومقالات وألعاب وأدوات مجانية في البرمجة والذكاء الاصطناعي للأطفال والمبتدئين مع مستر إسلام عاطف.'), body }));
    }
    if (kind === 'article' && a) {
      const arts = await list('articles');
      const x = arts.find((y) => y._id === a && live(y));
      if (!x) return send(res, 404, page({ host, path: req.url, title: 'غير موجود', description: '', body: '<h1>الصفحة غير موجودة</h1><a href="/read">كل المحتوى</a>' }), 'no-store');
      const d = parseDoc(x.content || x.htmlCode);
      const title = x.title || d.title;
      const others = arts.filter((y) => y._id !== a && live(y)).slice(0, 8);
      const body = `<article><h1>${esc(title)}</h1><p>${esc(x.category || '')} ${esc(String(x.createdAt || '').slice(0, 10))}</p>${d.body}</article>
<a class="app" href="/#/blog/${encodeURIComponent(a)}">اقرأه في المنصة التفاعلية</a>
<h2>مقالات أخرى</h2><ul>${others.map((y) => `<li><a href="/read/article/${encodeURIComponent(y._id)}">${esc(y.title)}</a></li>`).join('')}</ul>`;
      const image = imgUrl(x.imageUrl || x.image, host);
      return send(res, 200, page({ host, path: `/read/article/${encodeURIComponent(a)}`, title: `${title} | منصة إسلام عاطف`,
        description: desc(x.summary || d.text), body, image,
        ld: { '@context': 'https://schema.org', '@type': 'Article', headline: title, inLanguage: 'ar', datePublished: x.createdAt, image: image || undefined, author: { '@type': 'Person', name: 'Eslam Atef' } } }));
    }
    if ((kind === 'course' && a) || (kind === 'lesson' && a && b)) {
      const courses = await list('courses');
      const c = courses.find((y) => y._id === a && live(y));
      if (!c) return send(res, 404, page({ host, path: req.url, title: 'غير موجود', description: '', body: '<h1>الصفحة غير موجودة</h1><a href="/read">كل المحتوى</a>' }), 'no-store');
      const lessons = (c.lessons || []).filter((l) => l && l.id && live(l));
      const lessonLinks = lessons.map((l) => `<li><a href="/read/lesson/${encodeURIComponent(a)}/${encodeURIComponent(l.id)}">${esc(l.title)}</a></li>`).join('');
      if (kind === 'course') {
        const body = `<h1>${esc(c.title)}</h1><p>${esc(c.desc || '')}</p><p>${esc(c.duration || '')}</p>
<h2>المحاضرات</h2><ul>${lessonLinks || '<li>قريبا</li>'}</ul><a class="app" href="/courses?course=${encodeURIComponent(a)}">افتح الكورس في المنصة</a><p><a href="/read">كل المحتوى</a></p>`;
        return send(res, 200, page({ host, path: `/read/course/${encodeURIComponent(a)}`, title: `${c.title} | منصة إسلام عاطف`, description: desc(c.desc), body,
          ld: { '@context': 'https://schema.org', '@type': 'Course', name: c.title, description: c.desc, inLanguage: 'ar', isAccessibleForFree: true, provider: { '@type': 'Person', name: 'Eslam Atef' } } }));
      }
      const l = lessons.find((y) => y.id === b);
      if (!l) return send(res, 404, page({ host, path: req.url, title: 'غير موجود', description: '', body: '<h1>الدرس غير موجود</h1><a href="/read">كل المحتوى</a>' }), 'no-store');
      const d = parseDoc(l.content || l.htmlCode);
      const yt = l.youtubeUrl || l.videoUrl || '';
      const body = `<h1>${esc(l.title)}</h1><p>من كورس: <a href="/read/course/${encodeURIComponent(a)}">${esc(c.title)}</a></p>
${yt ? `<p><a href="${esc(yt)}" rel="noopener">شاهد الفيديو على يوتيوب</a></p>` : ''}${d.body}
<h2>باقي محاضرات الكورس</h2><ul>${lessonLinks}</ul><a class="app" href="/courses?course=${encodeURIComponent(a)}&lesson=${encodeURIComponent(b)}">افتح الدرس في المنصة</a>`;
      return send(res, 200, page({ host, path: `/read/lesson/${encodeURIComponent(a)}/${encodeURIComponent(b)}`, title: `${l.title} | ${c.title}`, description: desc(d.text), body,
        ld: { '@context': 'https://schema.org', '@type': 'LearningResource', name: l.title, inLanguage: 'ar', isPartOf: { '@type': 'Course', name: c.title } } }));
    }
    return send(res, 404, page({ host, path: req.url, title: 'غير موجود', description: '', body: '<h1>الصفحة غير موجودة</h1><a href="/read">كل المحتوى</a>' }), 'no-store');
  } catch (e) {
    return send(res, 500, '<!DOCTYPE html><meta charset="utf-8"><p>خطأ مؤقت، حاول لاحقا</p>', 'no-store');
  }
};
