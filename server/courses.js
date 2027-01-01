// api/courses.js  -  Phase C: /courses (the 5 official courses), /courses?course=ID (one course),
// /courses?course=ID&lesson=LID (one lesson). Also /courses/ID and /courses/ID/LID.
// Server-rendered from Firestore. Login, enrolment, quizzes and progress still live in the app.
let SEO0 = { pages: {} };
try { SEO0 = require('./seo.json'); } catch (e) { /* no overrides */ }
const seoPage = (p) => (SEO0.pages && SEO0.pages[p]) || {};
const { esc, list, getDoc, live, thumb, original, page, send, PROJECT, KEY, CACHE } = require('../api/_lib/site');

const DOC = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/courses`;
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
const getOne = (id) => getDoc('courses', id);
const getOneLive = (id) => getDoc('courses', id, { live: true }); // the course page shows a database edit at once

const HIDDEN = new Set(['03_scratch', '08_roblox_lua']);
const COURSES = [
  { id: '01_cs_fundamentals', n: '01', title: 'البرمجة والذكاء الاصطناعي للأطفال | من الصفر للاحتراف', category: 'الكورس التأسيسي الشامل', open: true, color: '#00E5FF', image: 'assets/images/courses/course_01.webp', desc: 'المدخل الشامل لفهم ما بداخل الكمبيوتر، كيفية عمل الإنترنت والشبكات، الأمان الرقمي، ومدخل الخوارزميات والتفكير البرمجي.' },
  { id: '06_ai_agents', n: '06', title: 'كورس وكلاء الذكاء الاصطناعي', category: 'الذكاء الاصطناعي', open: true, color: '#EC4899', image: 'assets/images/courses/course_06.webp', desc: 'كورس وكلاء الذكاء الاصطناعي والبرومبتات — ٤١ محاضرة، محاضرة كل يوم ٦ م.' },
];
// Courses that are not published on YouTube yet: no page on the site, and an old link goes back to /courses.
const RETIRED = new Set(['02_algorithms', '04_python', '05_ai_tools', '07_cybersecurity', '03_scratch', '08_roblox_lua', '06_roblox']);

function parseDoc(html) {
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
    return `<img${attrs}>`;
  });
  body = body.replace(/<h1[\s\S]*?<\/h1>/i, '').replace(/<h1/gi, '<h2').replace(/<\/h1>/gi, '</h2>');
  const text = body.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  return { body, text };
}
function ytId(l) {
  const s = [l.youtubeUrl, l.videoUrl, l.content, l.htmlCode].map((v) => String(v || '')).join(' ');
  const m = s.match(/youtube\.com\/embed\/([\w-]{6,})/i) || s.match(/youtu\.be\/([\w-]{6,})/i) || s.match(/youtube\.com\/watch\?v=([\w-]{6,})/i);
  return m ? m[1] : '';
}

// A short written paragraph for each lecture, so the page has real content next to the video:
// what the lecture covers and who it is for. Keyed by lesson id; a lecture without one keeps the
// generated intro line.
const LECTURE_NOTES = {
  lec_1794398353325: 'المحاضرة دي بتفتح باب الكمبيوتر للأطفال: إيه الفرق بين الهاردوير والسوفتوير، وإيه اللي بيدخل الجهاز وإيه اللي بيطلع منه، وليه كل جزء موجود. الشرح بأمثلة من البيت حوالين الطفل، وبيخلي أول لقاء مع الكمبيوتر مفيهوش مصطلحات محفوظة.',
  lec_1794399366369: 'بعد ما عرفنا مكونات الجهاز، المحاضرة دي بتعلّم الطفل يستخدمه باحتراف: إدارة الملفات والمجلدات، الاختصارات اللي بتوفر الوقت، والتنظيم اللي يخليه يلاقي شغله بسرعة. مناسبة لأي طفل بدأ يستخدم الكمبيوتر في المذاكرة أو المشاريع.',
  lec_1794399419925: 'رحلة الرسالة من جهاز الطفل لحد أمريكا في ثانية: إيه اللي بيحصل لما تبعت رسالة، ومين بيوصّلها، وليه بتوصل بسرعة كده. المحاضرة بتبسّط فكرة الإنترنت والشبكات من غير رياضيات، وبتجاوب على أسئلة الأطفال عن «إزاي ده بيحصل».',
  lec_1794861869538: 'الراوتر هو بوابة البيت للإنترنت، والمحاضرة دي بتشرح بيعمل إيه بالظبط: إزاي بيوزّع الاتصال على الأجهزة، وإيه الفرق بين الواي فاي والكابل، وليه الشبكة بتضعف في أوضة بعيدة. الشرح عملي وبيخلي الطفل يفهم بيته الرقمي.',
  lec_1795494082210: 'كلمة السر أول حماية حقيقية للطفل على الإنترنت. المحاضرة بتشرح إزاي كلمة السر القوية بتشتغل، وليه التكرار خطر، وإيه الخطوات اللي تخلي الحساب صعب على أي حد يحاول يدخل عليه. مناسبة للطفل وللأهل اللي بيتابعوا استخدامه.',
  lec_1796121410071: 'أول لقاء مع فكرة البرمجة: يعني إيه برنامج، وإزاي الكمبيوتر بينفّذ أوامر مكتوبة بلغة معينة، وليه الترتيب مهم. المحاضرة بتبدأ من الصفر تمامًا وبتخلي الطفل يشوف نفسه قادر يكتب أول تعليمات لجهاز.',
  lec_1796655394489: 'سكراتش ولا بايثون؟ المحاضرة دي بتقارن بين أول لغة يبدأ بيها الطفل: سكراتش بالبلوكات المرئية اللي بتعلّم التفكير البرمجي، وبايثون بالكود المكتوب اللي بيفتح باب الشغل الحقيقي. وبتقول إمتى يبدأ بإيه بالترتيب.',
  lec_1797265444556: 'الخوارزمية هي مجموعة خطوات مرتبة لحل مشكلة، والمحاضرة دي بتشرحها بأبسط مثال من الحياة اليومية قبل ما تدخل على الكود. الطفل بيخرج منها فاهم إن البرمجة تفكير منظم قبل ما تكون كتابة أوامر.',
};
const hasVideo = (l) => String(l.youtubeUrl || l.videoUrl || '').trim().length > 0;
const secs = (v) => String(v || '').split(':').map(Number).reduce((a, x) => a * 60 + (isNaN(x) ? 0 : x), 0);
const totalDur = (ls) => { const t = ls.reduce((a, l) => a + secs(l.duration), 0); if (!t) return ''; const h = Math.floor(t / 3600), m = Math.round((t % 3600) / 60); return h ? `${h} ساعة${m ? ` و${m} دقيقة` : ''}` : `${m} دقيقة`; };
const dur = (l) => String(l.duration || '').trim();
// Same split as the app: level 1 = lessons 1-5, level 2 = 6-14, the rest are extras.
function modules(lessons, cid) {
  const n = (l) => (typeof l.number === 'number' ? l.number : 0);
  const l1 = lessons.filter((l) => l.levelNumber === 1 || (n(l) >= 1 && n(l) <= 5));
  const l2 = lessons.filter((l) => l.levelNumber === 2 || (n(l) >= 6 && n(l) <= 14));
  const ex = lessons.filter((l) => !l1.includes(l) && !l2.includes(l));
  if (cid && cid !== '01_cs_fundamentals') return [['دروس الكورس', lessons]].filter((x) => x[1].length);
  return [['المستوى 1: عالم الكمبيوتر والإنترنت', l1], ['المستوى 2: التفكير البرمجي والخوارزميات', l2], ['المحاضرات الإضافية وتحديثات الأكاديمية', ex]].filter((x) => x[1].length);
}
const imgTag = (p, alt, w, h, eager) => {
  if (!p) return '';
  return `<img src="${esc(thumb(p))}" alt="${esc(alt)}" width="${w}" height="${h}" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} onerror="if(this.src.indexOf('/t/')>-1){this.onerror=null;this.src='${esc(original(p))}'}">`;
};
const lessonHref = (cid, lid) => `/courses/${encodeURIComponent(cid)}/${encodeURIComponent(lid)}`;
const courseHref = (cid) => `/courses/${encodeURIComponent(cid)}`;

const CSS = `
.ch1{max-width:1200px;margin:22px auto 0;padding:0 14px}
.ch1 .bx{border:1px solid var(--bd);border-radius:24px;padding:24px 20px;background:var(--card);text-align:center;box-shadow:0 4px 16px rgba(15,23,42,.05)}
.ch1 h1{margin:12px 0 8px;font-size:23px;font-weight:900;line-height:1.4}.ch1 p{margin:0 auto;max-width:750px;color:var(--mut);font-size:14px;line-height:1.75}
.cg{max-width:1200px;margin:22px auto 0;padding:0 14px;display:grid;grid-template-columns:1fr;gap:20px}
@media(min-width:650px){.cg{grid-template-columns:repeat(2,1fr)}}@media(min-width:980px){.cg{grid-template-columns:repeat(3,1fr)}}
.cc{border-radius:20px;background:var(--card);border:1.2px solid var(--bd);overflow:hidden;display:flex;flex-direction:column;box-shadow:0 6px 14px rgba(15,23,42,.06)}
.cc .im{position:relative;aspect-ratio:16/9;background:#E0F2FE}.cc .im img{width:100%;height:100%;object-fit:cover}
.cc .nb{position:absolute;top:12px;inset-inline-end:12px;background:rgba(0,0,0,.7);color:#fff;border-radius:99px;padding:3px 12px;font-weight:900;font-size:13px}
.cc .st{position:absolute;top:12px;inset-inline-start:12px;border-radius:8px;padding:5px 10px;font-weight:800;font-size:11px;color:#fff}
.cc .tx{padding:18px;display:flex;flex-direction:column;gap:6px;flex:1}.cc h3{margin:0;font-size:16.5px;font-weight:900;line-height:1.4}
.cc .ca{font-size:12.5px;font-weight:800}.cc .ds{color:var(--mut);font-size:13px;line-height:1.7}
.cc .bt{margin-top:auto;align-self:flex-start;display:inline-block;text-align:center;padding-inline:22px!important;border-radius:12px;padding:11px;font-weight:800;font-size:14px;background:var(--p);color:#fff}
.cc .soon{margin-top:8px;align-self:flex-start;background:var(--hov);border:1px solid var(--bd);color:var(--mut);border-radius:8px;padding:6px 12px;font-weight:800;font-size:12px}
.cd1{max-width:1000px;margin:0 auto;padding:18px 14px 0}.cr{font-size:13px;color:var(--mut);margin-bottom:12px}.cr a{color:var(--p);font-weight:700}
.hd1{background:var(--card);border:1px solid var(--bd);border-radius:20px;overflow:hidden;margin-bottom:16px}
.hd1 .im{aspect-ratio:16/7;background:#E0F2FE}.hd1 .im img{width:100%;height:100%;object-fit:cover}
.hd1 .in{padding:20px}.hd1 .ct{display:inline-block;border-radius:8px;padding:4px 12px;font-weight:800;font-size:13px;background:rgba(0,229,255,.12);color:#0891b2}
.hd1 h1{margin:10px 0 6px;font-size:23px;font-weight:900;line-height:1.4}.hd1 p{margin:0;color:var(--mut2);font-size:14px;line-height:1.8}
.meta{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.meta span{background:var(--hov);border:1px solid var(--bd);border-radius:10px;padding:5px 12px;font-weight:700;font-size:12.5px}
.go1{display:inline-block;margin-top:16px;background:var(--cy);color:#070B14;border-radius:14px;padding:12px 26px;font-weight:900;box-shadow:0 0 22px rgba(0,229,255,.3)}
.mod{background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:18px;margin-bottom:14px}.mod h2{margin:0 0 10px;font-size:17px;font-weight:900;display:flex;justify-content:space-between;gap:8px;align-items:center}
.mod h2 small{font-size:12px;color:var(--mut);font-weight:700}
.ls{list-style:none;margin:0;padding:0}.ls a{display:flex;gap:12px;align-items:center;padding:10px 4px;border-top:1px solid var(--bd);font-weight:700;font-size:14px}
.ls li:first-child a{border-top:0}.ls .no{flex:none;width:30px;height:30px;border-radius:50%;background:var(--hov);color:var(--p);display:grid;place-items:center;font-weight:900;font-size:13px}
.ls .t{flex:1;line-height:1.5}.ls .d{color:var(--mut);font-size:12px;flex:none}.ls a:hover .t{color:var(--p)}
.vid{position:relative;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000;margin-bottom:16px}.vid img,.vid iframe{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:cover}
.vid button{position:absolute;inset:0;width:100%;border:0;background:transparent;display:grid;place-items:center}.vid button i{width:68px;height:48px;border-radius:14px;background:#FF0000;display:grid;place-items:center}
.vid button i:after{content:"";border-style:solid;border-width:10px 0 10px 17px;border-color:transparent transparent transparent #fff;margin-inline-start:-4px}
.prose{background:var(--card);border:1px solid var(--bd);border-radius:20px;padding:22px 20px;font-size:16px;line-height:1.95;overflow-wrap:anywhere}
.prose h2,.prose h3{margin:1.5em 0 .5em;line-height:1.5}.prose img{max-width:100%;height:auto;border-radius:12px;display:block;margin:12px auto}
.prose pre{background:#0B0F19;color:#e2e8f0;padding:14px;border-radius:12px;overflow-x:auto;max-width:100%;direction:ltr;text-align:left;scrollbar-width:thin;scrollbar-color:#38BDF8 #1e293b;box-shadow:inset -14px 0 12px -12px rgba(56,189,248,.45)}
.prose pre::-webkit-scrollbar{height:9px}.prose pre::-webkit-scrollbar-thumb{background:#38BDF8;border-radius:9px}.prose pre::-webkit-scrollbar-track{background:#1e293b;border-radius:9px}
.prose table{border-collapse:collapse;width:100%;display:block;overflow:auto}.prose td,.prose th{border:1px solid var(--bd);padding:8px 10px}
.lf{display:block;width:100%;border:1px solid var(--bd);border-radius:20px;background:#fff}
.pn2{display:flex;gap:10px;justify-content:space-between;margin:16px 0}.pn2 a{flex:1;text-align:center;border:1px solid var(--bd);background:var(--card);border-radius:12px;padding:11px;font-weight:800;font-size:13.5px}
.note{margin:14px 0;border:1px dashed var(--bd);border-radius:12px;padding:12px 14px;color:var(--mut2);font-size:13px;line-height:1.7}.note a{color:var(--p);font-weight:800}
@media(min-width:900px){.ch1 h1{font-size:32px}.hd1 h1{font-size:30px}.prose{padding:30px 34px}}
`;
const VID_JS = `(function(){var b=document.getElementById('pv');if(!b)return;b.onclick=function(){var v=b.parentNode,i=document.createElement('iframe');i.src='https://www.youtube-nocookie.com/embed/'+b.getAttribute('data-v')+'?autoplay=1&rel=0';i.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';i.allowFullscreen=true;i.title='video';v.innerHTML='';v.appendChild(i)}})();`;

const FRAME_JS = `(function(){var f=document.getElementById('lf');if(!f)return;function r(){try{var d=f.contentDocument;if(d&&d.documentElement)f.style.height=Math.max(300,d.documentElement.scrollHeight)+'px'}catch(e){}}
f.onload=function(){r();try{new ResizeObserver(r).observe(f.contentDocument.body)}catch(e){}setInterval(r,1500)}})();`;

module.exports = async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'eslamatef-sepia.vercel.app';
  const u = new URL(req.url, 'http://x');
  const q = req.query || {};
  const cid = q.course || q.courseId || q.c || q.id || u.searchParams.get('course') || u.searchParams.get('courseId') || u.searchParams.get('c') || u.searchParams.get('id') || '';
  const lid = q.lesson || q.lessonId || q.l || u.searchParams.get('lesson') || u.searchParams.get('lessonId') || u.searchParams.get('l') || '';
  // A course that is not shown yet keeps no course page, but a lesson that is already published
  // still opens by its own link, so the content can be shared before the course is shown.
  // A retired course is closed for good: 301, not 302, so Google drops the URL instead of
  // keeping a temporary redirect alive (Islam, 25 Dec: 05_ai_tools is closed and gone).
  if (cid && RETIRED.has(cid)) { res.statusCode = 301; res.setHeader('Location', '/courses'); res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400'); return res.end(); }
  // One URL per course/lesson: the legacy query form is a permanent alias of the path form.
  const fromQuery = !!((q.course || q.courseId || q.c || u.searchParams.get('course') || u.searchParams.get('courseId') || u.searchParams.get('c') || u.searchParams.get('id')));
  if (cid && fromQuery && !q.clean && !(q.raw || u.searchParams.get('raw'))) {
    res.statusCode = 301;
    res.setHeader('Location', lid ? `/courses/${encodeURIComponent(cid)}/${encodeURIComponent(lid)}` : `/courses/${encodeURIComponent(cid)}`);
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    return res.end();
  }
  const notFound = () => send(res, 404, page({ host, path: '/courses', current: '/courses', title: 'غير موجود', description: '',
    body: '<style>.emp{max-width:600px;margin:60px auto;text-align:center;padding:0 14px}</style><div class="emp"><h2>الصفحة غير موجودة</h2><p><a class="btn cy" href="/courses">كل الكورسات</a></p></div>' }), 'no-store');
  try {
    if (!cid) {
      // A course is listed only when it has at least one published lesson, so a course
      // goes live by itself the moment its first lesson is published - no code change.
      const docs = await Promise.all(COURSES.map((c) => getOne(c.id).catch(() => null)));
      const pub = new Set();
      COURSES.forEach((c, i) => {
        const d = docs[i];
        if (d && live(d) && (d.lessons || []).some((l) => l && l.id && live(l) && hasVideo(l))) pub.add(c.id);
      });
      const items = COURSES.filter((c) => !HIDDEN.has(c.id) && pub.has(c.id));
      const cards = items.map((c, i) => `<article class="cc"><div class="im">${imgTag(c.image, c.title, 640, 360, i === 0)}<span class="nb">${c.n}</span><span class="st" style="background:${c.open ? '#0284C7' : '#334155'}">${c.open ? 'متاح الآن بالكامل ' : 'قريباً ⏳'}</span></div><div class="tx"><div class="ca" style="color:${c.color}">${esc(c.category)}</div><h3>${esc(c.title)}</h3><p class="ds">${esc(c.desc)}</p>${c.open ? `<a class="bt" href="${courseHref(c.id)}">تصفح الكورس وابدأ المشاهدة </a>` : '<span class="soon">⏳ قريباً</span>'}</div></article>`).join('');
      const body = `<style>${CSS}</style><section class="ch1"><div class="bx"><span class="tag">المسارات البرمجية المعتمدة (${items.length === 1 ? 'كورس تخصصي متدرج' : items.length + ' كورسات تخصصية متدرجة'})</span><h1>كورسات أكاديمية Eslam Atef | Code &amp; AI</h1><p>منهج عملي تطبيقي متدرج ينقل طفلك من فهم أساسيات التكنولوجيا حتى احتراف لغات البرمجة والذكاء الاصطناعي وصناعة الألعاب خطوة بخطوة.</p></div></section><div class="cg">${cards}</div>`;
      return send(res, 200, page({ host, path: '/courses', current: '/courses', body,
        title: seoPage('/courses').t || 'كورسات أكاديمية Eslam Atef | Code & AI',
        description: seoPage('/courses').d || 'منهج عملي متدرج ينقل طفلك من أساسيات التكنولوجيا حتى احتراف البرمجة والذكاء الاصطناعي خطوة بخطوة مع م. إسلام عاطف.',
        preload: items[0] ? `<link rel="preload" as="image" href="${esc(thumb(items[0].image))}" fetchpriority="high">` : '' }));
    }
    if (HIDDEN.has(cid)) return notFound();
    const c = await getOneLive(cid);
    if (!c || !live(c)) return notFound();
    const off = COURSES.find((o) => o.id === cid);
    const lessons = (c.lessons || []).filter((l) => l && l.id && live(l) && hasVideo(l));
    if (!lessons.length) return notFound(); // not published yet: no public page until lessons exist
    const title = (off && off.title) || c.title || 'الكورس';
    const crumbs = `<div class="cr"><a href="/">الرئيسية</a> / <a href="/courses">الكورسات</a>`;
    if (!lid) {
      const tot = lessons.length;
      const mods = modules(lessons, cid).map(([t, ls]) => `<section class="mod"><h2>${esc(t)}<small>${ls.length} دروس</small></h2><ul class="ls">${ls.map((l) => `<li><a href="${lessonHref(cid, l.id)}"><span class="no">${esc(l.number != null ? l.number : '•')}</span><span class="t">${esc(l.title)}</span>${dur(l) ? `<span class="d">${esc(dur(l))}</span>` : ''}</a></li>`).join('')}</ul></section>`).join('');
      const body = `<style>${CSS}</style><main class="cd1">${crumbs} / ${esc(title)}</div><header class="hd1"><div class="im">${imgTag((off && off.image) || c.image, title, 1000, 437, true)}</div><div class="in"><span class="ct">${esc((off && off.category) || c.category || '')}</span><h1>${esc(title)}</h1><p>${esc((off && off.desc) || c.desc || '')}</p><div class="meta"><span> ${tot} ${tot <= 10 ? 'محاضرات' : 'محاضرة'}</span>${totalDur(lessons) ? `<span>⏱ ${esc(totalDur(lessons))}</span>` : ''}<span>مجاني</span></div>${lessons[0] ? `<a class="go1" href="${lessonHref(cid, lessons[0].id)}">ابدأ مشاهدة الدورة الآن </a> <a class="go1" style="background:transparent;border:1.5px solid var(--p);color:var(--p);box-shadow:none" href="/profile">سجّل بالدورة</a>` : ''}</div></header>
<h2 style="font-size:20px;font-weight:900;margin:20px 0 12px">محتوى الدورة</h2>${mods || '<div class="note">لا توجد محاضرات منشورة حالياً في هذا الكورس. سيتم إضافة المحاضرات قريباً </div>'}</main>`;
      return send(res, 200, page({ host, path: `/courses/${encodeURIComponent(cid)}`, current: '/courses', body, title: `${title} | منصة إسلام عاطف`,
        description: String((off && off.desc) || c.desc || '').slice(0, 155),
        preload: `<link rel="preload" as="image" href="${esc(thumb((off && off.image) || c.image))}" fetchpriority="high">`,
        ld: { '@context': 'https://schema.org', '@type': 'Course', name: title, description: (off && off.desc) || c.desc, inLanguage: 'ar', isAccessibleForFree: true, provider: { '@type': 'Person', name: 'Eslam Atef' } } }), CACHE);
    }
    const idx = lessons.findIndex((l) => l.id === lid);
    if (idx < 0) return notFound();
    const l = lessons[idx];
    const raw = String(l.htmlCode || l.content || '');
    if (q.raw || u.searchParams.get('raw')) {
      // The lesson's own stored page (tabs, quiz, scripts), served as-is for the iframe below.
      res.statusCode = 200; res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', CACHE);
      return res.end(raw);
    }
    const isDoc = /<html|<!DOCTYPE|<body/i.test(raw);
    const vid = /youtube\.com\/embed|youtu\.be/i.test(raw) ? '' : ytId(l);
    const d = isDoc ? { body: '', text: '' } : parseDoc(raw);
    const frame = isDoc ? `<iframe id="lf" class="lf" src="${lessonHref(cid, lid)}?raw=1" title="${esc(l.title)}" loading="lazy" sandbox="allow-scripts allow-same-origin allow-popups allow-forms" style="height:700px"></iframe>` : '';
    const prev = lessons[idx - 1], next = lessons[idx + 1];
    const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…'; };
    // Lesson titles already carry the course and the lecture number ("… | المحاضرة 01 | كورس …");
    // keep the first two parts for the title tag so it stays inside the length Google shows.
    const lParts = String(l.title || '').split('|').map((x) => x.trim()).filter(Boolean);
    const lessonTitle = clip(lParts.slice(0, 2).join(' | ') || l.title, 60);
    const lessonDesc = String(d.text || `${lParts[0] || l.title} — محاضرة${l.number != null ? ' رقم ' + l.number : ''} من كورس «${clip(title, 30)}»${dur(l) ? '، مدتها ' + dur(l) : ''}.`).replace(/\s+/g, ' ').trim().slice(0, 155);
    const body = `<style>${CSS}</style><main class="cd1">${crumbs} / <a href="${courseHref(cid)}">${esc(title)}</a></div>
<h1 style="font-size:23px;font-weight:900;line-height:1.45;margin:0 0 10px">${esc(l.title)}</h1>
${d.text ? '' : `<p style="margin:0 0 14px;color:var(--mut2);font-size:15px;line-height:1.9">${esc(LECTURE_NOTES[lid] || `${lParts[0] || l.title} — محاضرة${l.number != null ? ' رقم ' + esc(String(l.number)) : ''} من كورس «${esc(title)}»${dur(l) ? '، ومدتها ' + esc(dur(l)) : ''}. ${esc(((off && off.desc) || c.desc || '').slice(0, 190))}`)}</p>`}
${vid ? `<div class="vid"><img src="https://i.ytimg.com/vi/${esc(vid)}/hqdefault.jpg" alt="${esc(l.title)}" width="480" height="360" loading="eager" decoding="async"><button type="button" id="pv" data-v="${esc(vid)}" aria-label="تشغيل الفيديو"><i></i></button></div>` : ''}
${frame}${d.text ? `<article class="prose">${d.body}</article>` : ''}
<div class="pn2">${prev ? `<a href="${lessonHref(cid, prev.id)}">→ السابق</a>` : '<span style="flex:1"></span>'}${next ? `<a href="${lessonHref(cid, next.id)}">التالي ←</a>` : '<span style="flex:1"></span>'}</div>
<div class="note">للتسجيل في الدورة وحفظ تقدمك: <a href="/profile">سجّل الدخول من هنا</a>. الاختبارات القصيرة للمحاضرات: <a href="/quiz">افتح الاختبارات</a>.</div>
${modules(lessons, cid).map(([t, ls]) => `<section class="mod"><h2>${esc(t)}<small>${ls.length} دروس</small></h2><ul class="ls">${ls.map((x) => `<li><a href="${lessonHref(cid, x.id)}"${x.id === lid ? ' style="color:var(--p)"' : ''}><span class="no">${esc(x.number != null ? x.number : '•')}</span><span class="t">${esc(x.title)}</span>${dur(x) ? `<span class="d">${esc(dur(x))}</span>` : ''}</a></li>`).join('')}</ul></section>`).join('')}</main>`;
    return send(res, 200, page({ host, path: `/courses/${encodeURIComponent(cid)}/${encodeURIComponent(lid)}`, current: '/courses', body, extraJs: VID_JS + FRAME_JS, title: lessonTitle,
      description: lessonDesc,
      ld: { '@context': 'https://schema.org', '@type': 'LearningResource', name: l.title, inLanguage: 'ar', isPartOf: { '@type': 'Course', name: title } } }), CACHE);
  } catch (e) {
    return send(res, 500, '<!DOCTYPE html><meta charset="utf-8"><p>خطأ مؤقت، حاول لاحقا</p>', 'no-store');
  }
};
