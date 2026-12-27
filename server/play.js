// api/play.js  -  Phase D: the games library (/games) and the tools library (/tools).
// /games, /games?game=ID (play inside the page), /tools, /tools?tool=ID (run inside the page).
// The games and tools themselves are the existing standalone HTML files under /games and /tools.
const { esc, page, send, CACHE } = require('../api/_lib/site');

const DATA = {"cats": [{"id": "all", "name": "الكل", "color": "#0284C7", "desc": "جميع الألعاب التعليمية وثلاثية الأبعاد"}, {"id": "memory", "name": "الذاكرة", "color": "#8B5CF6", "desc": "ألعاب تقوية وتنشيط الذاكرة البصرية والتسلسلية"}, {"id": "logic", "name": "المنطق", "color": "#06B6D4", "desc": "ألغاز برمجية وتحديات التفكير الاستنتاجي"}, {"id": "math", "name": "الرياضيات", "color": "#10B981", "desc": "حسابات رياضية سريعة وممتعة بطريقة تفاعلية"}, {"id": "shape", "name": "الأشكال", "color": "#F59E0B", "desc": "تميز الأشكال الهندسية والأنماط ثلاثية الأبعاد"}, {"id": "focus", "name": "التركيز", "color": "#EC4899", "desc": "ألعاب سرعة البديهة والتركيز البصري العالي"}, {"id": "word", "name": "الكلمات", "color": "#6366F1", "desc": "تكوين الكلمات اللغوية وحل الألغاز النصية"}, {"id": "create", "name": "الإبداع", "color": "#F97316", "desc": "ألعاب التفكير الابتكاري والتشكيل الإبداعي"}, {"id": "brain", "name": "الذكاء", "color": "#14B8A6", "desc": "تحديات ذكاء متقدمة تجمع بين كل المهارات"}], "games": [{"id": "bug-hunter", "name": "صائد الأخطاء", "sub": "اصطد الخطأ في كود بايثون · ١٠ مستويات", "cat": "logic", "url": "/games/bug-hunter.html", "isNew": true}, {"id": "chess", "name": "الشطرنج", "sub": "إنت ضد الكمبيوتر", "cat": "brain", "url": "", "isNew": false}, {"id": "memory", "name": "مطابقة الذاكرة", "sub": "٦ أزواج", "cat": "memory", "url": "", "isNew": false}, {"id": "simon", "name": "سيمون الألوان", "sub": "تذكر التسلسل", "cat": "memory", "url": "", "isNew": false}, {"id": "cubes", "name": "مكعبات الأنماط", "sub": "نمط +١", "cat": "logic", "url": "", "isNew": false}, {"id": "numbers", "name": "الأرقام الضايعة", "sub": "كمّل السلسلة", "cat": "math", "url": "", "isNew": false}, {"id": "catch", "name": "اصطاد الشكل", "sub": "السرعة والتركيز", "cat": "focus", "url": "", "isNew": false}, {"id": "maze", "name": "المتاهة", "sub": "", "cat": "shape", "url": "", "isNew": false}, {"id": "missing", "name": "مين الناقص", "sub": "٤ أشكال", "cat": "memory", "url": "", "isNew": false}, {"id": "patterns", "name": "تكرار الأنماط", "sub": "٨ جولات", "cat": "memory", "url": "", "isNew": false}, {"id": "sounds", "name": "ذاكرة الأصوات", "sub": "", "cat": "memory", "url": "", "isNew": false}, {"id": "orderpics", "name": "ترتيب الصور", "sub": "", "cat": "memory", "url": "", "isNew": false}, {"id": "hidden", "name": "الشكل المخفي", "sub": "", "cat": "memory", "url": "", "isNew": false}, {"id": "recallnum", "name": "تذكر الأرقام", "sub": "", "cat": "memory", "url": "", "isNew": false}, {"id": "next", "name": "اللي جاي بعدين", "sub": "كمّل الأرقام", "cat": "logic", "url": "", "isNew": false}, {"id": "odd", "name": "مين المختلف", "sub": "٨ جولات", "cat": "logic", "url": "", "isNew": false}, {"id": "seq", "name": "الترتيب الصح", "sub": "", "cat": "logic", "url": "", "isNew": false}, {"id": "scale", "name": "الميزان", "sub": "", "cat": "logic", "url": "", "isNew": false}, {"id": "heavy", "name": "الأثقل والأخف", "sub": "مين الأتقل", "cat": "logic", "url": "", "isNew": false}, {"id": "riddles", "name": "ألغاز مصورة", "sub": "", "cat": "logic", "url": "", "isNew": false}, {"id": "chain", "name": "تكملة السلسلة", "sub": "", "cat": "logic", "url": "", "isNew": false}, {"id": "liar", "name": "مين بيكدب", "sub": "الشكل الدخيل", "cat": "logic", "url": "", "isNew": false}, {"id": "add", "name": "الجمع السريع", "sub": "جمع سريع", "cat": "math", "url": "", "isNew": false}, {"id": "sub", "name": "الطرح", "sub": "طرح", "cat": "math", "url": "", "isNew": false}, {"id": "count", "name": "العد بالمكعبات", "sub": "عدّ المكعبات", "cat": "math", "url": "", "isNew": false}, {"id": "compare", "name": "الأكبر والأصغر", "sub": "كبير وصغير", "cat": "math", "url": "", "isNew": false}, {"id": "mult", "name": "الضرب بالمصفوفة", "sub": "ضرب بالمصفوفة", "cat": "math", "url": "", "isNew": false}, {"id": "missingnum", "name": "العدد الناقص", "sub": "العدد الناقص", "cat": "math", "url": "", "isNew": false}, {"id": "fractions", "name": "الكسور بالبيتزا", "sub": "الجزء الملوّن", "cat": "math", "url": "", "isNew": false}, {"id": "shapes", "name": "أشكال وألوان", "sub": "أشكال وألوان", "cat": "shape", "url": "", "isNew": false}, {"id": "tangram", "name": "التانجرام", "sub": "", "cat": "shape", "url": "", "isNew": false}, {"id": "shadow", "name": "الظل الصح", "sub": "طابق الظل", "cat": "shape", "url": "", "isNew": false}, {"id": "netcube", "name": "المكعب المفتوح", "sub": "", "cat": "shape", "url": "", "isNew": false}, {"id": "mirror", "name": "الانعكاس", "sub": "", "cat": "shape", "url": "", "isNew": false}, {"id": "piece", "name": "القطعة الناقصة", "sub": "", "cat": "shape", "url": "", "isNew": false}, {"id": "areas", "name": "بناء المساحات", "sub": "", "cat": "shape", "url": "", "isNew": false}, {"id": "diff", "name": "الفروقات", "sub": "لاقي الفرق", "cat": "focus", "url": "", "isNew": false}, {"id": "tapseen", "name": "اضغط لما تشوف", "sub": "اللون الصح", "cat": "focus", "url": "", "isNew": false}, {"id": "follow", "name": "اتبع النور", "sub": "", "cat": "focus", "url": "", "isNew": false}, {"id": "numseq", "name": "الأرقام المتسلسلة", "sub": "+٣ كل مرة", "cat": "focus", "url": "", "isNew": false}, {"id": "eagle", "name": "عين الصقر", "sub": "لاقي الشكل", "cat": "focus", "url": "", "isNew": false}, {"id": "letter", "name": "الحرف الناقص", "sub": "", "cat": "word", "url": "", "isNew": false}, {"id": "matchword", "name": "وصّل الكلمة بالصورة", "sub": "", "cat": "word", "url": "", "isNew": false}, {"id": "flipword", "name": "الكلمة المقلوبة", "sub": "", "cat": "word", "url": "", "isNew": false}, {"id": "scramble", "name": "الحروف المبعثرة", "sub": "", "cat": "word", "url": "", "isNew": false}, {"id": "opposite", "name": "عكس الكلمة", "sub": "", "cat": "word", "url": "", "isNew": false}, {"id": "plural", "name": "الجمع والمفرد", "sub": "", "cat": "word", "url": "", "isNew": false}, {"id": "bridge", "name": "لغز الجسر", "sub": "", "cat": "create", "url": "", "isNew": false}, {"id": "steps", "name": "رتب الخطوات", "sub": "", "cat": "create", "url": "", "isNew": false}, {"id": "story", "name": "القصة الناقصة", "sub": "", "cat": "create", "url": "", "isNew": false}, {"id": "flag", "name": "صمم العلم", "sub": "", "cat": "create", "url": "", "isNew": false}, {"id": "machine", "name": "الآلة البسيطة", "sub": "", "cat": "create", "url": "", "isNew": false}, {"id": "tictactoe", "name": "إكس أو", "sub": "إنت X ضد الكمبيوتر", "cat": "brain", "url": "", "isNew": false}, {"id": "connect4", "name": "أربعة في صف", "sub": "وصّل ٤ قرص ضد الكمبيوتر", "cat": "brain", "url": "", "isNew": false}, {"id": "hanoi", "name": "أبراج هانوي", "sub": "انقل الأقراص للعمود التاني", "cat": "brain", "url": "", "isNew": false}, {"id": "slide", "name": "لغز الأرقام", "sub": "رتّب الأرقام من ١ لـ ٨", "cat": "brain", "url": "", "isNew": false}, {"id": "sudoku", "name": "سودوكو مصغّر", "sub": "كل رقم مرة واحدة في الصف والعمود والمربع", "cat": "brain", "url": "", "isNew": false}, {"id": "lights", "name": "طفّي النور", "sub": "اطفي كل المربعات المنوّرة", "cat": "brain", "url": "", "isNew": false}, {"id": "nim", "name": "لعبة العيدان", "sub": "اللي ياخد آخر عود يكسب", "cat": "brain", "url": "", "isNew": false}, {"id": "reversi", "name": "ريفرسي", "sub": "اقلب أقراص الكمبيوتر للونك", "cat": "brain", "url": "", "isNew": false}], "tools": [{"id": "pdf-merge", "title": "دمج وتقسيم PDF", "desc": "اجمع عدة ملفات PDF في ملف واحد منظم، أو قسّم ملف واستخرج الصفحات التي تحتاجها بسهولة وسرعة.", "cat": "أدوات PDF", "color": "#EF4444", "file": "codeai-pdf.html"}, {"id": "img-to-pdf", "title": "تحويل الصور لـ PDF", "desc": "رتّب صورك وحولها إلى ملف PDF عالي الجودة بصفحة مستقلة لكل صورة وبدون فقدان الوضوح.", "cat": "أدوات PDF", "color": "#F97316", "file": "codeai-img2pdf.html"}, {"id": "pdf-compress", "title": "ضغط ملفات PDF", "desc": "قلل حجم ملفات PDF الكبيرة لتسهيل إرسالها ومشاركتها مع الحفاظ على جودة المستند.", "cat": "أدوات PDF", "color": "#E11D48", "file": "codeai-pdfcomp.html"}, {"id": "pdf-images", "title": "استخراج الصور من PDF", "desc": "اسحب جميع الصور الموجودة داخل ملف PDF ونزّلها بصيغة PNG وبدقتها الأصلية دفعة واحدة.", "cat": "أدوات PDF", "color": "#EA580C", "file": "codeai-pdfimg.html"}, {"id": "pdf-text", "title": "استخراج النص من PDF", "desc": "استخرج النصوص العربية والإنجليزية من ملفات PDF صفحة بصفحة لنسخها أو حفظها كملف نصي.", "cat": "أدوات PDF", "color": "#DC2626", "file": "codeai-pdftext.html"}, {"id": "image-compress", "title": "ضغط وتصغير الصور", "desc": "صغّر حجم صورك وقلل أبعادها بنسبة تصل إلى 80% في ثوانٍ معدودة دون رفعها لأي سيرفر.", "cat": "الميديا والصوت", "color": "#0284C7", "file": "codeai-compress.html"}, {"id": "file-converter", "title": "محوّل الملفات الشامل", "desc": "حوّل بين صيغ الصور والصوت والملفات النصية المختلفة بسهولة وأمان تام داخل المتصفح.", "cat": "الميديا والصوت", "color": "#06B6D4", "file": "codeai-converter.html"}, {"id": "audio-fixer", "title": "تحسين ومعالجة الصوت", "desc": "ارفع مستوى الصوت المنخفض، قلل الضجيج والتشويش، واحفظ ملفك بجودة WAV أو MP3.", "cat": "الميديا والصوت", "color": "#0D9488", "file": "codeai-audfix.html"}, {"id": "voice-recorder", "title": "مسجّل الصوت الاحترافي", "desc": "سجّل صوتك من الميكروفون مع عدّاد دقيق ومؤشر للموجات الصوتية ونزّل التسجيل MP3 أو WAV.", "cat": "الميديا والصوت", "color": "#10B981", "file": "codeai-recorder.html"}, {"id": "html-editor", "title": "محرر HTML وCSS المباشر", "desc": "محرر كود فوري مع معاينة حية سريعة لتصميم صفحات الويب وتجربة الأكواد التفاعلية.", "cat": "أدوات المطورين", "color": "#8B5CF6", "file": "codeai-htmled.html"}, {"id": "python-explainer", "title": "شرح كود بايثون سطر بسطر", "desc": "الصق كود بايثون واحصل على تحليل وشرح تعليمي مبسط باللغة العربية لكل سطر برمجي.", "cat": "أدوات المطورين", "color": "#6366F1", "file": "codeai-pyexp.html"}, {"id": "base64-tool", "title": "تشفير وفك Base64", "desc": "حوّل النصوص والملفات والصور إلى صيغة Base64 والعكس بسرعة مع أزرار نسخ فورية.", "cat": "أدوات المطورين", "color": "#A855F7", "file": "codeai-b64.html"}, {"id": "seo-sitemap", "title": "مولّد ملفات الـ SEO", "desc": "أنشئ ملفات sitemap.xml وrobots.txt الاحترافية لموقعك بضغطة زر واحدة لتحسين أرشفة محركات البحث.", "cat": "أدوات المطورين", "color": "#3B82F6", "file": "codeai-sitemap.html"}, {"id": "qr-generator", "title": "مولّد QR Code الذكي", "desc": "أنشئ رموز QR مخصصة للروابط، أرقام الواتساب، والواي فاي، ونزلها بدقة عالية PNG أو SVG.", "cat": "أدوات المطورين", "color": "#14B8A6", "file": "codeai-qr.html"}, {"id": "pomodoro", "title": "مؤقت بومودورو للإنتاجية", "desc": "نظام إدارة الوقت المثالي (25 دقيقة تركيز + 5 دقائق راحة) مع تنبيهات صوتية وإحصائيات جلسات.", "cat": "النصوص والإنتاجية", "color": "#F59E0B", "file": "codeai-pomo.html"}, {"id": "word-repeater", "title": "فاحص تكرار الكلمات", "desc": "حلل مقالك ومحتواك واكتشف الكلمات الأكثر تكراراً لضبط الصياغة وتحسين جودة الكتابة.", "cat": "النصوص والإنتاجية", "color": "#D97706", "file": "codeai-repeat.html"}, {"id": "text-cleaner", "title": "منظّف ومنسق النصوص", "desc": "أزل المسافات الزائدة، والأسطر الفارغة، ووحّد علامات الترقيم ونسّق النص العربي بنقرة واحدة.", "cat": "النصوص والإنتاجية", "color": "#10B981", "file": "codeai-tclean.html"}, {"id": "cycle-calculator", "title": "حاسبة الصحة والخصوبة", "desc": "حساب مواعيد الدورة الشهرية وفترات الخصوبة والتبويض بدقة مع تقويم توضيحي مريح.", "cat": "النصوص والإنتاجية", "color": "#EC4899", "file": "codeai-cycle.html"}]};
const CATS = DATA.cats;
// Content lives in Firestore now; the built-in DATA above stays as the fallback so a Firestore
// A tool copied out of Firestore may carry its code inline instead of a file name; the repo
// still ships the standalone page for every tool, so the card links to it and Google can follow.
// The tools snapshot carries only the Firestore document (_id + the code), so the card's
// title, description and file come from the build-time list for the same tool.
const toolMeta = (t) => {
  const d = DATA.tools.find((x) => x && (x.id === t._id || x.id === t.id)) || {};
  return Object.assign({}, d, t, {
    title: t.title || d.title || '',
    desc: t.desc || d.desc || '',
    cat: t.cat || d.cat || '',
    color: t.color || d.color || 'var(--p)',
    file: t.file || d.file || '',
  });
};
const toolHref = (t) => (t.file ? `/tools/${esc(t.file)}` : '/tools');
const toolCard = (t) => `<article class="tc" data-c="${esc(t.cat)}" data-t="${esc((t.title + ' ' + t.desc + ' ' + t.cat).toLowerCase())}"><span class="ct" style="color:${t.color}">${esc(t.cat)}</span><h3>${esc(t.title)}</h3><p class="ds" style="margin:0">${esc(t.desc)}</p><a class="bt" style="color:${t.color};border-color:${t.color}" href="${toolHref(t)}">تشغيل الأداة ▶</a></article>`;

// hiccup can never take the games or tools pages down.
// The lists come from the build snapshot (scripts/snapshot.js copies games and tools out of
// Firestore), so a page view costs no Firestore reads. The file copy answers only if the
// snapshot has nothing yet.
const SNAP = (() => { try { return require('./data/snapshot.json'); } catch (e) { return {}; } })();
const snapList = (k, fallback) => {
  const v = Array.isArray(SNAP[k]) && SNAP[k].length ? SNAP[k].slice() : fallback;
  return v.sort((a, b) => (a.order || 0) - (b.order || 0));
};
let GAMES = snapList('games', DATA.games), TOOLS = snapList('tools', DATA.tools);
async function refreshContent() {}

const CSS = `
.ph{max-width:1200px;margin:22px auto 0;padding:0 14px}
.ph .bx{border:1px solid var(--bd);border-radius:24px;padding:24px 20px;background:var(--card);text-align:center;box-shadow:0 4px 16px rgba(15,23,42,.05)}
.ph h1{margin:12px 0 8px;font-size:23px;font-weight:900;line-height:1.4}.ph p{margin:0 auto;max-width:760px;color:var(--mut);font-size:14px;line-height:1.75}
.sr{margin:18px auto 0;max-width:560px;display:block;width:100%;border:1px solid var(--bd);background:var(--bg);color:var(--ink);border-radius:14px;padding:12px 16px;font:inherit;font-size:14px}
.cats{display:flex;gap:8px;overflow-x:auto;padding:16px 14px 4px;max-width:1200px;margin:0 auto;scrollbar-width:none}.cats::-webkit-scrollbar{display:none}
.ch{flex:none;border:1px solid var(--bd);background:var(--card);color:var(--mut2);border-radius:99px;padding:7px 16px;font-weight:700;font-size:13px}
.ch.on{background:var(--p);border-color:var(--p);color:#fff}
.pg{max-width:1200px;margin:10px auto 0;padding:10px 14px;display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
@media(min-width:700px){.pg{grid-template-columns:repeat(3,1fr);gap:16px}}@media(min-width:1000px){.pg{grid-template-columns:repeat(4,1fr)}}
.pc{position:relative;border-radius:18px;background:var(--card);border:1.2px solid var(--bd);padding:16px 14px;display:flex;flex-direction:column;gap:6px;box-shadow:0 6px 14px rgba(15,23,42,.05);transition:.15s;min-height:128px}
.pc:hover{transform:translateY(-3px)}.pc h3{margin:0;font-size:15px;font-weight:900;line-height:1.4}.pc .sb{color:var(--mut);font-size:12px;line-height:1.6}
.pc .ct{font-size:11.5px;font-weight:800}.pc .nw{position:absolute;top:10px;inset-inline-end:10px;background:#EF4444;color:#fff;border-radius:6px;padding:1px 8px;font-size:10.5px;font-weight:800}
.pc .go{margin-top:auto;font-size:12.5px;font-weight:800;color:var(--p)}
.tg{max-width:1200px;margin:10px auto 0;padding:10px 14px;display:grid;grid-template-columns:1fr;gap:14px}
@media(min-width:650px){.tg{grid-template-columns:repeat(2,1fr)}}@media(min-width:1000px){.tg{grid-template-columns:repeat(3,1fr)}}
.tc{border-radius:18px;background:var(--card);border:1.2px solid var(--bd);padding:18px;display:flex;flex-direction:column;gap:6px;box-shadow:0 6px 14px rgba(15,23,42,.05)}
.tc h3{margin:0;font-size:16px;font-weight:900}.tc .ds{color:var(--mut);font-size:13px;line-height:1.7}.tc .ct{font-size:12px;font-weight:800}
.tc .bt{margin-top:auto;align-self:flex-start;border:1.5px solid;border-radius:12px;padding:8px 18px;font-weight:800;font-size:13.5px}
.emp{max-width:600px;margin:40px auto;text-align:center;color:var(--mut);padding:0 14px}
.pl{max-width:1100px;margin:0 auto;padding:16px 14px 0}.pl .tb{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.pl .tb h1{flex:1;margin:0;font-size:19px;font-weight:900;min-width:150px}.pl .tb a{border:1px solid var(--bd);background:var(--card);border-radius:10px;padding:8px 14px;font-weight:800;font-size:13px}
.pl iframe{display:block;width:100%;border:1px solid var(--bd);border-radius:18px;background:#fff}
.pl iframe.lf{height:600px}
.pl iframe.gf{height:460px;height:min(460px,calc(100dvh - 160px));min-height:380px}
@media(min-width:900px){.ph h1{font-size:32px}}
`;

const FIT_JS = `(function(){var f=document.getElementById('tf');if(!f)return;function r(){try{var d=f.contentDocument;if(d&&d.documentElement)f.style.height=Math.max(420,d.documentElement.scrollHeight)+'px'}catch(e){}}
f.onload=function(){r();try{new ResizeObserver(r).observe(f.contentDocument.body)}catch(e){}setInterval(r,1500)}})();`;

const FILTER_JS = `(function(){var d=document,q=d.getElementById('q'),cs=d.querySelectorAll('.ch'),it=d.querySelectorAll('[data-c]'),em=d.getElementById('emp'),cat='all';
function f(){var s=(q&&q.value||'').trim().toLowerCase(),n=0;it.forEach(function(c){if(c.classList.contains('ch'))return;var ok=(cat==='all'||c.getAttribute('data-c')===cat)&&(!s||c.getAttribute('data-t').indexOf(s)>-1);c.hidden=!ok;if(ok)n++});em.hidden=n>0}
if(q)q.oninput=f;cs.forEach(function(b){b.onclick=function(){cat=b.getAttribute('data-c');cs.forEach(function(x){x.classList.toggle('on',x===b)});f()}})})();`;

const chip = (id, name, on) => `<button type="button" class="ch${on ? ' on' : ''}" data-c="${esc(id)}">${esc(name)}</button>`;
const gameUrl = (g) => g.url || `/games/index.html?game=${encodeURIComponent(g.id)}&embed=1`;
const notFound = (res, host, cur) => send(res, 404, page({ host, path: cur, current: cur, title: 'غير موجود', description: '',
  body: `<style>${CSS}</style><div class="emp"><h2>الصفحة غير موجودة</h2><p><a class="btn cy" href="${cur}">رجوع</a></p></div>` }), 'no-store');

// The code stored from the panel is served here, so an edit reaches the site without a repo file.
async function playCode(req, res) {
  const u = new URL(req.url || '/', 'https://x');
  const col = String(u.searchParams.get('col') || 'tools');
  const id = String(u.searchParams.get('id') || '');
  const list = col === 'games' ? GAMES : TOOLS;
  const it = list.find((x) => (x._id || x.id) === id);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // One read per play, cached at the edge for ten minutes: the tool's code lives with its
  // document, and the snapshot only says that it exists.
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=600, stale-while-revalidate=3600');
  let code = (it && it.code) || '';
  if (!code && it && it.hasCode) {
    try {
      const PROJECT = process.env.FIREBASE_PROJECT_ID || 'eslam-atef-code-ai';
      const KEY = process.env.FIREBASE_API_KEY || 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U';
      const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/${col}/${encodeURIComponent(id)}?key=${KEY}`);
      if (r.ok) {
        const j = await r.json();
        const f = (j.fields && j.fields.code) || {};
        code = f.stringValue || '';
      }
    } catch (e) { code = ''; }
  }
  if (!code) {
    res.statusCode = 200;
    return res.end('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
      + '<body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#F8FAFC;font-family:Cairo,system-ui,sans-serif">'
      + '<div style="text-align:center;padding:24px"><div style="font-size:34px">🛠️</div>'
      + '<p style="font-weight:900;font-size:17px;color:#0F172A;margin:10px 0 4px">الأداة قيد التجهيز</p>'
      + '<p style="font-size:13px;color:#64748B;margin:0">هترجع تشتغل قريب.</p></div></body></html>');
  }
  return res.end(code);
}

module.exports.playCode = playCode;

module.exports = async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'eslamatef-sepia.vercel.app';
  const u = new URL(req.url, 'http://x');
  const q = req.query || {};
  const kind = (q.kind || (u.pathname.startsWith('/tools') ? 'tools' : 'games'));
  // One URL per library: /games/ and /tools/ are the same pages as /games and /tools.
  if (/^\/(games|tools)\/$/.test(u.pathname)) {
    // Drop the internal rewrite params (p, kind) so the public URL stays clean.
    const sp = new URLSearchParams(u.search || '');
    sp.delete('p'); sp.delete('kind');
    const qs = sp.toString();
    res.statusCode = 301;
    res.setHeader('Location', u.pathname.replace(/\/+$/, '') + (qs ? '?' + qs : ''));
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    return res.end();
  }
  await refreshContent();
  try {
    if (kind === 'tools') {
      const id = q.tool || u.searchParams.get('tool') || q.id || u.searchParams.get('id') || '';
      if (id) {
        const t = TOOLS.find((x) => x.id === id || x.file.replace(/\.html$/, '') === id);
        if (!t) return notFound(res, host, '/tools');
        const src = t.codeUrl ? t.codeUrl : (t.code || t.hasCode ? `/api/play?col=tools&id=${encodeURIComponent(t._id || t.id)}` : `/tools/${esc(t.file)}`);
        const body = `<style>${CSS}</style><main class="pl"><div class="tb"><h1>${esc(t.title)}</h1><a href="${src}" target="_blank" rel="noopener">فتح في نافذة كاملة ↗</a><a href="/tools">→ كل الأدوات</a></div><iframe id="tf" class="lf" src="${src}" title="${esc(t.title)}" sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-downloads allow-modals" allow="microphone; clipboard-write"></iframe></main>`;
        return send(res, 200, page({ host, path: `/tools/${esc(t.file)}`, current: '/tools', body, title: `${t.title} | الأدوات الذكية | منصة إسلام عاطف`, description: t.desc.slice(0, 155), extraJs: FIT_JS, noFab: true }), CACHE);
      }
      const cats = [...new Set(TOOLS.map((t) => t.cat))];
      const body = `<style>${CSS}</style><section class="ph"><div class="bx"><span class="tag">خصوصية تامة · معالجة 100% داخل جهازك دون رفع أي بيانات</span><h1>الأدوات الذكية والبرمجية</h1><p>مجموعة أدوات مجانية متكاملة لملفات الـ PDF، الميديا، الأكواد البرمجية، وتحسين الإنتاجية</p><input class="sr" id="q" type="search" placeholder="ابحث في الأدوات (مثال: PDF, صور, QR, بايثون)..." aria-label="بحث"></div></section>
<div class="cats">${chip('all', 'الكل', true)}${cats.map((c) => chip(c, c)).join('')}</div>
<div class="tg">${TOOLS.map((t) => toolCard(toolMeta(t))).join('')}</div>
<div class="emp" id="emp" hidden><h3>لم يتم العثور على أي أدوات مطابقة</h3><p>جرّب البحث بكلمة أخرى أو تغيير التصنيف</p></div>`;
      return send(res, 200, page({ host, path: '/tools', current: '/tools', body, extraJs: FILTER_JS, title: 'الأدوات الذكية والبرمجية المجانية | منصة إسلام عاطف',
        description: 'أدوات مجانية لملفات PDF والصور والصوت والأكواد وتحسين الإنتاجية. معالجة كاملة داخل جهازك دون رفع أي بيانات.' }));
    }
    const id = q.game || u.searchParams.get('game') || q.id || u.searchParams.get('id') || '';
    if (id) {
      const g = GAMES.find((x) => x.id === id);
      if (!g) return notFound(res, host, '/games');
      const body = `<style>${CSS}</style><main class="pl"><div class="tb"><h1>${esc(g.name)}</h1><a href="${esc(gameUrl(g).replace('&embed=1', ''))}" target="_blank" rel="noopener">فتح في تبويب جديد ↗</a><a href="/games">→ كل الألعاب</a></div><iframe class="gf" src="${esc(gameUrl(g))}" title="${esc(g.name)}" sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-modals" allow="fullscreen"></iframe></main>`;
      return send(res, 200, page({ host, path: '/games', current: '/games', body, title: `${g.name} | مكتبة الألعاب | منصة إسلام عاطف`, description: (g.sub || g.name).slice(0, 155), noFab: true }), CACHE);
    }
    const catOf = (c) => CATS.find((x) => x.id === c) || CATS[1];
    const body = `<style>${CSS}</style><section class="ph"><div class="bx"><span class="tag">ألعاب ذكاء 3D · من عمر 5 حتى 12 سنة وما فوق</span><h1>مكتبة الألعاب التفاعلية ثلاثية الأبعاد</h1><p>كل الألعاب في نفس الصفحة — دوس على أي لعبة وتلعبها في الحال، مجاناً وبدون تحميل</p></div></section>
<div class="cats">${CATS.map((c, i) => chip(c.id, c.name, i === 0)).join('')}</div>
<div class="pg">${GAMES.map((g) => { const c = catOf(g.cat); return `<a class="pc" href="/games?game=${encodeURIComponent(g.id)}" data-c="${esc(g.cat)}" data-t="${esc((g.name + ' ' + g.sub).toLowerCase())}">${g.isNew ? '<span class="nw">جديد</span>' : ''}<span class="ct" style="color:${c.color}">${esc(c.name)}</span><h3>${esc(g.name)}</h3><span class="sb">${esc(g.sub)}</span><span class="go">العب الآن ▶</span></a>`; }).join('')}</div>
<div class="emp" id="emp" hidden><h3>لا توجد ألعاب في هذا التصنيف حالياً</h3></div>`;
    return send(res, 200, page({ host, path: '/games', current: '/games', body, extraJs: FILTER_JS, title: 'مكتبة الألعاب التفاعلية ثلاثية الأبعاد | منصة إسلام عاطف',
      description: 'ألعاب ذكاء وذاكرة ومنطق ثلاثية الأبعاد للأطفال من 5 سنوات، تلعبها فوراً مجاناً وبدون تحميل.' }));
  } catch (e) {
    return send(res, 500, '<!DOCTYPE html><meta charset="utf-8"><p>خطأ مؤقت، حاول لاحقا</p>', 'no-store');
  }
};
