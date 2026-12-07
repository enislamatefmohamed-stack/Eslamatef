// api/blog.js  -  Phase B: the articles list (/blog, /articles) and one article (/blog?id=ID, /blog/ID).
// Server-rendered from Firestore, same data as the Flutter articles page.
const { esc, list, getDoc, live, thumb, original, page, send, PROJECT, KEY, CACHE } = require('../api/_lib/site');

const DOC = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/articles`;
const F = ['title', 'category', 'imageUrl', 'image', 'thumbnail', 'cover', 'displayOrder', 'order', 'createdAt', 'summary', 'isPublished', 'status', 'scheduledPublishDate'];

// ---- Firestore value decoding (single document) ----
function val(f) {
  if (!f) return undefined;
  if ('stringValue' in f) return f.stringValue;
  if ('booleanValue' in f) return f.booleanValue;
  if ('integerValue' in f) return Number(f.integerValue);
  if ('doubleValue' in f) return f.doubleValue;
  if ('arrayValue' in f) return (f.arrayValue.values || []).map(val);
  if ('mapValue' in f) { const o = {}; const m = f.mapValue.fields || {}; for (const k in m) o[k] = val(m[k]); return o; }
  return undefined;
}
const getOne = (id) => getDoc('articles', id);

const num = (v, d) => (typeof v === 'number' ? v : d);
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const arDate = (v) => { const d = new Date(v); return (!v || isNaN(d.getTime())) ? '' : `${d.getDate()} ${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
const newestFirst = (x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || ''));

// Category names in old documents differ in hamza / yaa / taa-marbuta spelling and have typos.
const normCat = (v) => String(v == null ? '' : v).replace(/[\u064B-\u0652\u0670\u0640]/g, '')
  .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647')
  .replace(/\s+/g, ' ').trim().toLowerCase();
const CAT_ALIAS = { 'الامن السبراني': 'الامن السيبراني', 'الامن الالكتروني': 'الامن السيبراني' };
const catKey = (v) => { const n = normCat(v); return CAT_ALIAS[n] || n; };

function relatedArticles(arts, current) {
  const key = catKey(current.category);
  if (!key) return [];
  const pool = arts.filter((y) => y._id !== current._id && live(y));
  const out = pool.filter((y) => catKey(y.category) === key).sort(newestFirst).slice(0, 6);
  if (out.length < 3) {
    const seen = new Set(out.map((y) => y._id));
    for (const y of pool.slice().sort(newestFirst)) { if (out.length >= 3) break; if (!seen.has(y._id)) { out.push(y); seen.add(y._id); } }
  }
  return out;
}

// Same cleaning as /read: drop scripts, styles, iframes, inline handlers; give every image real
// dimensions (the stored 1672x941 PNGs) and lazy loading, first one eager + high priority.
function parseDoc(html, keepH1) {
  html = html || '';
  const m = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  let body = m ? m[1] : html;
  body = body.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '').replace(/\son\w+="[^"]*"/gi, '').replace(/javascript:/gi, '');
  let n = 0;
  body = body.replace(/<img\b([^>]*)>/gi, (mm, a) => {
    let attrs = a; const first = n++ === 0;
    if (!/\bwidth=/i.test(attrs) || !/\bheight=/i.test(attrs)) attrs += ' width="1672" height="941"';
    if (!/\bloading=/i.test(attrs)) attrs += first ? ' loading="eager"' : ' loading="lazy"';
    if (!/\bdecoding=/i.test(attrs)) attrs += ' decoding="async"';
    if (first && !/\bfetchpriority=/i.test(attrs)) attrs += ' fetchpriority="high"';
    return `<img${attrs}>`;
  });
  if (!keepH1) body = body.replace(/<h1[\s\S]*?<\/h1>/i, '').replace(/<h1/gi, '<h2').replace(/<\/h1>/gi, '</h2>');
  const text = body.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return { body, text };
}


// ---- Full-page articles: keep the original look, scoped to the article box ----
// The stored article is a whole HTML page with its own <style>. Its rules are re-written so every
// selector starts with the article container, and html / body / :root map to the container itself.
function scopeCss(css, scope) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@import[^;]*;/gi, '');
  let i = 0, out = '';
  const mapSel = (sel) => sel.split(',').map((x) => {
    x = x.trim(); if (!x) return '';
    x = x.replace(/(^|[\s>+~(])(html|body|:root)(?![\w-])/gi, (m, pre) => pre + '\u0001');
    if (x.indexOf('\u0001') > -1) return x.replace(/\u0001/g, scope);
    return `${scope} ${x}`;
  }).filter(Boolean).join(',');
  function block() { // reads from "{" to its matching "}"; returns inner text
    let d = 0, st = i;
    for (; i < css.length; i++) { const c = css[i]; if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { i++; return css.slice(st + 1, i - 1); } } }
    return css.slice(st + 1);
  }
  function rules(text) {
    const save = [css, i]; css = text; i = 0; let res = '';
    while (i < css.length) {
      const b = css.indexOf('{', i); if (b < 0) break;
      const head = css.slice(i, b).trim(); i = b;
      const inner = block();
      if (/^@(media|supports)/i.test(head)) res += `${head}{${rules(inner)}}`;
      else if (/^@(keyframes|-webkit-keyframes|font-face)/i.test(head)) res += `${head}{${inner}}`;
      else if (head.startsWith('@')) continue;
      else res += `${mapSel(head)}{${inner}}`;
    }
    css = save[0]; i = save[1]; return res;
  }
  out = rules(css);
  return out;
}
function parseArticle(html) {
  html = html || '';
  const styles = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []).map((t) => t.replace(/^<style[^>]*>|<\/style>$/gi, '')).join('\n');
  const d = parseDoc(html, true);
// Server-rendered from Firestore, same data as the Flutter articles page.
const { esc, list, getDoc, live, thumb, original, page, send, PROJECT, KEY, CACHE } = require('../api/_lib/site');

const DOC = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/articles`;
const F = ['title', 'category', 'imageUrl', 'image', 'thumbnail', 'cover', 'displayOrder', 'order', 'createdAt', 'summary', 'isPublished', 'status', 'scheduledPublishDate'];

// ---- Firestore value decoding (single document) ----
function val(f) {
  if (!f) return undefined;
  if ('stringValue' in f) return f.stringValue;
  if ('booleanValue' in f) return f.booleanValue;
  if ('integerValue' in f) return Number(f.integerValue);
  if ('doubleValue' in f) return f.doubleValue;
  if ('arrayValue' in f) return (f.arrayValue.values || []).map(val);
  if ('mapValue' in f) { const o = {}; const m = f.mapValue.fields || {}; for (const k in m) o[k] = val(m[k]); return o; }
  return undefined;
}
const getOne = (id) => getDoc('articles', id);

const num = (v, d) => (typeof v === 'number' ? v : d);
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const arDate = (v) => { const d = new Date(v); return (!v || isNaN(d.getTime())) ? '' : `${d.getDate()} ${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
const newestFirst = (x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || ''));

// Category names in old documents differ in hamza / yaa / taa-marbuta spelling and have typos.
const normCat = (v) => String(v == null ? '' : v).replace(/[\u064B-\u0652\u0670\u0640]/g, '')
  .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647')
  .replace(/\s+/g, ' ').trim().toLowerCase();
const CAT_ALIAS = { 'الامن السبراني': 'الامن السيبراني', 'الامن الالكتروني': 'الامن السيبراني' };
const catKey = (v) => { const n = normCat(v); return CAT_ALIAS[n] || n; };

function relatedArticles(arts, current) {
  const key = catKey(current.category);
  if (!key) return [];
  const pool = arts.filter((y) => y._id !== current._id && live(y));
  const out = pool.filter((y) => catKey(y.category) === key).sort(newestFirst).slice(0, 6);
  if (out.length < 3) {
    const seen = new Set(out.map((y) => y._id));
    for (const y of pool.slice().sort(newestFirst)) { if (out.length >= 3) break; if (!seen.has(y._id)) { out.push(y); seen.add(y._id); } }
  }
  return out;
}

// Same cleaning as /read: drop scripts, styles, iframes, inline handlers; give every image real
// dimensions (the stored 1672x941 PNGs) and lazy loading, first one eager + high priority.
function parseDoc(html, keepH1) {
  html = html || '';
  const m = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  let body = m ? m[1] : html;
  body = body.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '').replace(/\son\w+="[^"]*"/gi, '').replace(/javascript:/gi, '');
  let n = 0;
  body = body.replace(/<img\b([^>]*)>/gi, (mm, a) => {
    let attrs = a; const first = n++ === 0;
    if (!/\bwidth=/i.test(attrs) || !/\bheight=/i.test(attrs)) attrs += ' width="1672" height="941"';
    if (!/\bloading=/i.test(attrs)) attrs += first ? ' loading="eager"' : ' loading="lazy"';
    if (!/\bdecoding=/i.test(attrs)) attrs += ' decoding="async"';
    if (first && !/\bfetchpriority=/i.test(attrs)) attrs += ' fetchpriority="high"';
    return `<img${attrs}>`;
  });
  if (!keepH1) body = body.replace(/<h1[\s\S]*?<\/h1>/i, '').replace(/<h1/gi, '<h2').replace(/<\/h1>/gi, '</h2>');
  const text = body.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return { body, text };
}


// ---- Full-page articles: keep the original look, scoped to the article box ----
// The stored article is a whole HTML page with its own <style>. Its rules are re-written so every
// selector starts with the article container, and html / body / :root map to the container itself.
function scopeCss(css, scope) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@import[^;]*;/gi, '');
  let i = 0, out = '';
  const mapSel = (sel) => sel.split(',').map((x) => {
    x = x.trim(); if (!x) return '';
    x = x.replace(/(^|[\s>+~(])(html|body|:root)(?![\w-])/gi, (m, pre) => pre + '\u0001');
    if (x.indexOf('\u0001') > -1) return x.replace(/\u0001/g, scope);
    return `${scope} ${x}`;
  }).filter(Boolean).join(',');
  function block() { // reads from "{" to its matching "}"; returns inner text
    let d = 0, st = i;
    for (; i < css.length; i++) { const c = css[i]; if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { i++; return css.slice(st + 1, i - 1); } } }
    return css.slice(st + 1);
  }
  function rules(text) {
    const save = [css, i]; css = text; i = 0; let res = '';
    while (i < css.length) {
      const b = css.indexOf('{', i); if (b < 0) break;
      const head = css.slice(i, b).trim(); i = b;
      const inner = block();
      if (/^@(media|supports)/i.test(head)) res += `${head}{${rules(inner)}}`;
      else if (/^@(keyframes|-webkit-keyframes|font-face)/i.test(head)) res += `${head}{${inner}}`;
      else if (head.startsWith('@')) continue;
      else res += `${mapSel(head)}{${inner}}`;
    }
    css = save[0]; i = save[1]; return res;
  }
  out = rules(css);
  return out;
}
function parseArticle(html) {
  html = html || '';
  const styles = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []).map((t) => t.replace(/^<style[^>]*>|<\/style>$/gi, '')).join('\n');
  const d = parseDoc(html, true);
  return { body: d.body, text: d.text, css: scopeCss(styles, '.art') };
}


// Articles from the newer publisher come as a bare fragment: an <h1>, paragraphs and a plain
// <nav class="toc">, with no <style> and no header block. The older stored pages bring their own
// hero header, badge and "toc-card". For a page with no styles of its own we build the same hero
// (category badge, H1, lead paragraph) and give the article the same look, scoped to .art.
const BARE_CSS = `
.art{--primary:#0284c7;--primary-dark:#0369a1;--secondary:#0f172a;--border:#e2e8f0;--radius:16px;--shadow:0 10px 30px -5px rgba(15,23,42,.08);font-size:1.08rem;line-height:1.95}
.art .article-header{background:linear-gradient(135deg,#0f172a 0%,#1e293b 50%,#0369a1 100%);color:#fff;padding:56px 40px;border-radius:var(--radius);margin-bottom:32px;box-shadow:var(--shadow);position:relative;overflow:hidden}
.art .article-header::before{content:'';position:absolute;top:-50px;right:-50px;width:220px;height:220px;background:radial-gradient(circle,rgba(2,132,199,.35) 0%,transparent 70%);border-radius:50%}
.art .badge{display:inline-block;background:rgba(2,132,199,.35);border:1px solid rgba(255,255,255,.25);color:#7dd3fc;padding:8px 20px;border-radius:999px;font-size:.92rem;font-weight:700;margin-bottom:22px}
.art .article-header h1{font-size:2.45rem;font-weight:900;line-height:1.35;margin:0 0 22px;color:#fff}
.art .lead{font-size:1.22rem;line-height:1.85;opacity:.92;font-weight:500;margin:0;color:#fff}
.art .article-body>p,.art .article-body>ul,.art .article-body>ol,.art .article-body>blockquote,.art .article-body>pre,.art .article-body>figure{max-width:100%}
.art h2{font-size:1.85rem;font-weight:800;margin:44px 0 20px;border-right:5px solid var(--primary);padding-right:18px;scroll-margin-top:90px}
.art h3{font-size:1.4rem;font-weight:700;color:var(--primary-dark);margin:30px 0 16px}
.art p{margin:0 0 22px;color:#334155}
html[data-theme=dark] .art p{color:#cbd5e1}
.art nav.toc{background:#f1f5f9;border:1px solid #cbd5e1;border-radius:var(--radius);padding:28px 32px;margin:0 0 40px;box-shadow:0 4px 12px rgba(0,0,0,.03)}
.art nav.toc h2{font-size:1.35rem;font-weight:800;color:var(--secondary);margin:0 0 18px;border:0;padding:0 0 12px;border-bottom:2px solid #cbd5e1}
.art nav.toc ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px 20px;counter-reset:t}
.art nav.toc li{counter-increment:t}
.art nav.toc a{text-decoration:none;color:#1e293b;font-weight:700;font-size:.96rem;display:flex;gap:8px;align-items:center}
.art nav.toc a::before{content:'\\2190';color:var(--primary);font-weight:900}
.art nav.toc a:hover{color:var(--primary)}
.art figure{margin:38px 0;border-radius:var(--radius);overflow:hidden;border:1px solid var(--border);box-shadow:var(--shadow);background:#f8fafc}
.art figure img{width:100%;height:auto;display:block}
.art figcaption{padding:16px 20px;font-size:.95rem;color:#475569;font-weight:600;text-align:center;border-top:1px solid var(--border);background:#fff}
.art pre{background:#0f172a;border-radius:14px;padding:22px;margin:28px 0;color:#f8fafc;font-family:Consolas,'Courier New',monospace;direction:ltr;text-align:left;overflow-x:auto;border:1px solid #334155;font-size:.95rem;line-height:1.65}
.art pre code{background:none;color:inherit;padding:0}
.art p code,.art li code,.art td code{background:#e0f2fe;color:#075985;padding:2px 7px;border-radius:6px;font-family:Consolas,monospace;font-size:.92em;direction:ltr;unicode-bidi:embed}
.art blockquote{margin:28px 0;padding:22px 26px;background:#f0f9ff;border-right:5px solid var(--primary);border-radius:14px;color:#075985}
.art blockquote p{margin:0;color:inherit}
.art ul,.art ol{padding-right:26px;margin:0 0 22px}
.art li{margin-bottom:8px}
.art a{color:var(--primary);text-decoration:underline}
.art nav.toc a{text-decoration:none}
.art .faq-item{background:#fff;border:1px solid var(--border);border-radius:14px;padding:18px 22px;margin:0 0 14px}
.art .faq-question{font-weight:800;font-size:1.08rem;color:var(--secondary);margin:0 0 8px}
.art .faq-answer{color:#334155}
.art .sources-card{background:#f8fafc;border:1px solid var(--border);border-radius:var(--radius);padding:26px 30px;margin:40px 0}
.art .sources-card h2{margin-top:0;font-size:1.3rem}
.art .author-card{background:#fff;border:1px solid var(--border);border-radius:var(--radius);padding:24px 28px;margin:36px 0 0;box-shadow:var(--shadow)}
.art .author-info h3{font-size:1.2rem;font-weight:800;color:var(--secondary);margin:0 0 6px}
.art .author-info p{font-size:.94rem;color:#475569;margin:0}
@media(max-width:640px){.art .article-header{padding:36px 20px}.art .article-header h1{font-size:1.85rem}.art h2{font-size:1.5rem}.art nav.toc{padding:22px 18px}}
`;
function bareHeader(body, x) {
  const hm = body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const titleHtml = hm ? hm[1] : esc(x.title || 'مقال');
  let rest = hm ? body.replace(hm[0], '') : body;
  let lead = '';
  const pm = rest.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
  if (pm) { lead = pm[1]; rest = rest.replace(pm[0], ''); }
  const badge = x.category ? `<span class="badge">${esc(x.category)}</span>` : '';
  const head = `<header class="article-header">${badge}<h1>${titleHtml}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</header>`;
  return head + rest;
}

const coverOf = (x) => {
  const v = String(x.imageUrl || x.image || x.thumbnail || x.cover || '').trim();
  if (!v || /صوره|placeholder/.test(v)) return '';
  return v;
};
const hrefOf = (x) => `/blog?id=${encodeURIComponent(x._id)}`;

const CSS = `
.bh{max-width:1200px;margin:22px auto 0;padding:0 14px}
.bh .bx{border:1px solid var(--bd);border-radius:24px;padding:24px 20px;background:var(--card);text-align:center;box-shadow:0 4px 16px rgba(15,23,42,.05)}
.bh h1{margin:12px 0 8px;font-size:24px;font-weight:900;line-height:1.4}.bh p{margin:0 auto;max-width:720px;color:var(--mut);font-size:14px;line-height:1.75}
.sr{margin:18px auto 0;max-width:560px;display:block;width:100%;border:1px solid var(--bd);background:var(--bg);color:var(--ink);border-radius:14px;padding:12px 16px;font:inherit;font-size:14px}
.cats{display:flex;gap:8px;overflow-x:auto;padding:16px 14px 4px;max-width:1200px;margin:0 auto;scrollbar-width:none}.cats::-webkit-scrollbar{display:none}
.ch{flex:none;border:1px solid var(--bd);background:var(--card);color:var(--mut2);border-radius:99px;padding:7px 16px;font-weight:700;font-size:13px}
.ch b{margin-inline-start:6px;background:var(--hov);border-radius:99px;padding:0 8px;font-size:11.5px}
.ch.on{background:var(--p);border-color:var(--p);color:#fff}.ch.on b{background:rgba(255,255,255,.25)}
.ag{max-width:1200px;margin:10px auto 0;padding:10px 14px;display:grid;grid-template-columns:1fr;gap:18px}
@media(min-width:620px){.ag{grid-template-columns:repeat(2,1fr)}}@media(min-width:960px){.ag{grid-template-columns:repeat(3,1fr)}}
.ag .cd{width:auto;height:auto;min-height:300px}
.ag .cd .tx{padding:14px 14px 16px}.ag .cd h3{-webkit-line-clamp:2;font-size:15px}.ag .cd .go{padding-top:10px}
.ag .cd .im{height:auto;aspect-ratio:16/9}.ag .cd .im.no{background:linear-gradient(135deg,#0284C7,#818CF8)}
.emp{max-width:600px;margin:40px auto;text-align:center;color:var(--mut);padding:0 14px}
.ar.wide{max-width:1000px}
.art{overflow-wrap:anywhere;border-radius:20px;overflow:hidden}.art img{max-width:100%;height:auto}
.art pre,.prose pre{max-width:100%}.art table{max-width:100%;display:block;overflow:auto;border-collapse:collapse;table-layout:auto}.art th,.art td{min-width:150px!important;word-break:normal!important;overflow-wrap:break-word!important;white-space:normal!important;vertical-align:top}.art .table-responsive{overflow-x:auto;max-width:100%}
.art .article-header,.art .article-header h1,.art .article-header h2{color:#fff}
.art .article-header p,.art .article-header div,.art .article-header span,.art .article-header li,.art .article-header small{color:#e2e8f0}
.ar{max-width:900px;margin:0 auto;padding:18px 14px 0}
.ar .top2{display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px}
.ar .bk2{color:var(--p);font-weight:800;font-size:14px}
.shb{border:1px solid #10B981;color:#10B981;background:transparent;border-radius:10px;padding:8px 14px;font-weight:800;font-size:13px}
.ah{background:var(--card);border:1px solid var(--bd);border-radius:20px;padding:22px 20px;margin-bottom:16px}
.ah .ct{display:inline-block;background:rgba(2,132,199,.12);color:var(--p);border-radius:8px;padding:4px 12px;font-weight:800;font-size:13px}
.ah h1{margin:12px 0 6px;font-size:24px;font-weight:900;line-height:1.4}.ah .dt{color:var(--mut);font-size:13px}
.prose{background:var(--card);border:1px solid var(--bd);border-radius:20px;padding:22px 20px;font-size:16px;line-height:1.95;overflow-wrap:anywhere}
.prose h2,.prose h3{margin:1.5em 0 .5em;line-height:1.5}.prose h2{border-right:4px solid var(--p);padding-right:12px}
.prose img{max-width:100%;height:auto;border-radius:12px;display:block;margin:12px auto}
.prose pre{background:#0B0F19;color:#e2e8f0;padding:14px;border-radius:12px;overflow-x:auto;direction:ltr;text-align:left;scrollbar-width:thin;scrollbar-color:#38BDF8 #1e293b}
.art pre,.prose pre{overflow-x:auto;scrollbar-width:thin;scrollbar-color:#38BDF8 #1e293b;box-shadow:inset -14px 0 12px -12px rgba(56,189,248,.45)}
.art pre::-webkit-scrollbar,.prose pre::-webkit-scrollbar{height:9px}.art pre::-webkit-scrollbar-thumb,.prose pre::-webkit-scrollbar-thumb{background:#38BDF8;border-radius:9px}.art pre::-webkit-scrollbar-track,.prose pre::-webkit-scrollbar-track{background:#1e293b;border-radius:9px}
.prose table{border-collapse:collapse;width:100%;display:block;overflow:auto}.prose td,.prose th{border:1px solid var(--bd);padding:8px 10px;min-width:120px;overflow-wrap:normal;word-break:normal;vertical-align:top}.prose th{background:var(--hov)}
.prose blockquote{margin:1em 0;padding:8px 16px;background:var(--hov);border-right:4px solid var(--pl);border-radius:8px}
.prose a{color:var(--p);text-decoration:underline}
.rel2{max-width:1200px;margin:34px auto 0;padding:0 14px}.rel2 h2{font-size:22px;font-weight:900;margin:0 0 12px}
@media(min-width:900px){.bh h1{font-size:34px}.ah h1{font-size:30px}.prose{padding:30px 34px}}
`;

function card(x, eager) {
  const c = coverOf(x);
  const src = c ? esc(thumb(c)) : '', orig = c ? esc(original(c)) : '';
  const img = c ? `<img src="${src}" alt="${esc(x.title)}" width="640" height="360" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} onerror="if(this.src.indexOf('/t/')>-1){this.onerror=null;this.src='${orig}'}">` : '';
  return `<a class="cd" href="${hrefOf(x)}" data-c="${esc(catKey(x.category || 'عام'))}" data-t="${esc(String(x.title || '').toLowerCase())}"><div class="im${c ? '' : ' no'}">${img}<span class="bd" style="border-color:#0284C7cc">${esc(x.category || 'عام')}</span></div><div class="tx"><h3>${esc(x.title || 'مقال')}</h3>${x.createdAt || x.summary ? `<div class="st">${esc(arDate(x.createdAt))}${x.createdAt && x.summary ? ' · ' : ''}${esc(String(x.summary || '').slice(0, 110))}</div>` : ''}<div class="go" style="color:#0891b2">اقرأ المقال ←</div></div></a>`;
}

const LIST_JS = `(function(){var d=document,q=d.getElementById('q'),cs=d.querySelectorAll('.ch'),cs2=d.querySelectorAll('.ag .cd'),em=d.getElementById('emp'),cat='الكل';
function f(){var s=(q.value||'').trim().toLowerCase(),n=0;cs2.forEach(function(c){var ok=(cat==='الكل'||c.getAttribute('data-c')===cat)&&(!s||c.getAttribute('data-t').indexOf(s)>-1);c.hidden=!ok;if(ok)n++});em.hidden=n>0}
q.oninput=f;cs.forEach(function(b){b.onclick=function(){cat=b.getAttribute('data-c');cs.forEach(function(x){x.classList.toggle('on',x===b)});f()}})})();`;

const SHARE_JS = `(function(){var b=document.getElementById('shb');if(!b)return;b.onclick=function(){var u=location.origin+'/blog?id='+b.getAttribute('data-id');
if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){b.textContent='تم نسخ الرابط '});else prompt('انسخ الرابط',u)}})();`;

// Stored article bodies still link to the old /read shapes, which only 301 to the current pages.
// Rewrite them to the real targets so the article links straight to /blog and /courses.
function fixOldLinks(s) {
  return String(s || '')
    .replace(/(?:https?:\/\/(?:www\.)?eslamatef-sepia\.vercel\.app)?\/read\/article\/([A-Za-z0-9_-]+)/g, '/blog/$1')
    .replace(/(?:https?:\/\/(?:www\.)?eslamatef-sepia\.vercel\.app)?\/read\/course\/([A-Za-z0-9_-]+)/g, '/courses/$1');
}

module.exports = async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'eslamatef-sepia.vercel.app';
  const u = new URL(req.url, 'http://x');
  const id = (req.query && (req.query.id || req.query.article || req.query.articleId)) || u.searchParams.get('id') || u.searchParams.get('article') || '';
  try {
    if (!id) {
      const arts = await list('articles', F);
      const A = arts.filter(live).sort((a, b) => {
        const oa = num(a.displayOrder, num(a.order, 50)), ob = num(b.displayOrder, num(b.order, 50));
        return oa !== ob ? oa - ob : newestFirst(a, b);
      });
      // One chip per category, even when old documents spell it differently.
      const groups = new Map();
      for (const a of A) { const k = catKey(a.category || 'عام'); const g = groups.get(k) || { label: a.category || 'عام', n: 0, labels: new Map() }; g.n++; g.labels.set(a.category || 'عام', (g.labels.get(a.category || 'عام') || 0) + 1); groups.set(k, g); }
      for (const g of groups.values()) g.label = [...g.labels].sort((p, q) => q[1] - p[1])[0][0];
      const chips = [`<button type="button" class="ch on" data-c="الكل">الكل<b>${A.length}</b></button>`]
        .concat([...groups].map(([k, g]) => `<button type="button" class="ch" data-c="${esc(k)}">${esc(g.label)}<b>${g.n}</b></button>`)).join('');
      const body = `<style>${CSS}</style>
<section class="bh"><div class="bx"><span class="tag"> المقالات والتدوينات البرمجية</span><h1>مدونة التقنية والبرمجة والذكاء الاصطناعي</h1><p>شروحات مقالية متخصصة، أدلة إرشادية ممتعة، وأحدث أسرار علوم الحاسب والذكاء الاصطناعي مع م. إسلام عاطف.</p>
<input class="sr" id="q" type="search" placeholder="ابحث في المقالات والمواضيع..." aria-label="بحث"></div></section>
<div class="cats">${chips}</div>
<div class="ag">${A.map((a, i) => card(a, i < 2)).join('')}</div>
<div class="emp" id="emp" hidden><h3>لم يتم العثور على مقالات تطابق بحثك</h3><p>سيتم إضافة مقالات وتدوينات ممتعة قريباً جداً، ترقبوا كل جديد!</p></div>`;
      return send(res, 200, page({
        host, path: '/blog', current: '/blog', body, extraJs: LIST_JS,
        title: 'المقالات والتدوينات التقنية | منصة إسلام عاطف',
        description: 'شروحات مقالية متخصصة وأدلة إرشادية في علوم الحاسب والبرمجة والذكاء الاصطناعي مع م. إسلام عاطف.',
        preload: A[0] && coverOf(A[0]) ? `<link rel="preload" as="image" href="${esc(thumb(coverOf(A[0])))}" fetchpriority="high">` : '',
      }));
    }

    const [x, arts] = await Promise.all([getOne(id), list('articles', F)]);
    if (!x || !live(x)) {
      return send(res, 404, page({ host, path: '/blog', current: '/blog', title: 'المقال غير موجود', description: '',
        body: '<div class="emp"><h2>المقال غير موجود</h2><p><a class="btn cy" href="/blog">كل المقالات</a></p></div>' }), 'no-store');
    }
    const raw = fixOldLinks(String(x.content || x.htmlCode || ''));
    const full = /<html|<!DOCTYPE|<body/i.test(raw);
    const d = full ? parseArticle(raw) : parseDoc(raw);
    let related = []; try { related = relatedArticles(arts, x); } catch (e) { related = []; }
    const rel = related.length ? `<section class="rel2"><h2>مقالات ذات صلة</h2><div class="ag" style="padding:0">${related.map((y) => card(y, false)).join('')}</div></section>` : '';
    const cover = coverOf(x);
    const image = cover ? (/^https?:/.test(cover) ? cover : `https://${host}${original(cover)}`) : '';
    // A full stored page brings its own title block (like the app, which skips its own card for these).
    const head = full ? '' : `<header class="ah"><span class="ct">${esc(x.category || 'عام')}</span><h1>${esc(x.title || 'مقال')}</h1>${x.createdAt ? `<div class="dt">${esc(arDate(x.createdAt))}</div>` : ''}</header>`;
    const bare = full && !/\S/.test(d.css) && !/class="article-header"/.test(d.body);
    const art = full
      ? `<article class="art"><style>${bare ? BARE_CSS : d.css}</style>${bare ? bareHeader(d.body, x) : d.body}</article>`
      : `<article class="prose">${d.body}</article>`;
    const body = `<style>${CSS}</style><main class="ar${full ? ' wide' : ''}"><div class="top2"><a class="bk2" href="/blog">→ كل المقالات</a><button type="button" class="shb" id="shb" data-id="${esc(x._id)}"> مشاركة المقال</button></div>
${head}${art}</main>${rel}`;
    return send(res, 200, page({
      host, path: `/blog/${encodeURIComponent(x._id)}`, current: '/blog', body, extraJs: SHARE_JS, image,
      title: `${x.title || 'مقال'} | منصة إسلام عاطف`,
      description: String(x.summary || d.text).slice(0, 155),
      ld: { '@context': 'https://schema.org', '@type': 'Article', headline: x.title, inLanguage: 'ar', datePublished: x.createdAt, image: image || undefined, author: { '@type': 'Person', name: 'Eslam Atef' } },
    }), CACHE);
  } catch (e) {
    return send(res, 500, '<!DOCTYPE html><meta charset="utf-8"><p>خطأ مؤقت، حاول لاحقا</p>', 'no-store');
  }
};
