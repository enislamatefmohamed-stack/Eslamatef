// api/pages.js  -  Phase E: the static public pages /about, /contact and /privacy.
// Same content as the Flutter pages, rendered as plain HTML. The contact form posts here
// (POST /contact) and the message is written to the Firestore `contacts` collection,
// exactly like the app does.
const { esc, page, send, CACHE, PROJECT, KEY, thumb, original, list } = require('../api/_lib/site');

const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

// ---- small inline icons (24x24, currentColor) ----
const I = {
  ok: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1 3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5l-9-4zm-1.5 15.5-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4-7 7z"/></svg>',
  chat: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z"/></svg>',
  send: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M2 21 23 12 2 3v7l15 2-15 2v7z"/></svg>',
  mail: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z"/></svg>',
  users: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M16 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm-8 0a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm0 2c-3 0-8 1.5-8 4.5V21h16v-3.5C16 14.5 11 13 8 13zm8 0h-1.3c1.4 1 2.3 2.3 2.3 4.5V21h7v-3.5c0-3-5-4.5-8-4.5z"/></svg>',
  clock: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 11H7v-2h4V6h2v7z"/></svg>',
  book: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M21 4H3a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1zM11 17H5V7h6v10zm8 0h-6V7h6v10z"/></svg>',
  star: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="m12 17.3-6.2 3.7 1.6-7L2 9.2l7.1-.6L12 2l2.9 6.6 7.1.6-5.4 4.8 1.6 7z"/></svg>',
  brain: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a4 4 0 0 0-4 4 4 4 0 0 0-2 7.5V16a4 4 0 0 0 6 3.4 4 4 0 0 0 6-3.4v-2.5A4 4 0 0 0 16 6a4 4 0 0 0-4-4zm1 18h-2v-3h2v3z"/></svg>',
  tree: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 4 9h3v4h4V9h3L12 2zM4 15h5v3H4zm11 0h5v3h-5zM9 19h6v3H9z"/></svg>',
  spark: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2zm7 12 .9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9L19 14zM5 13l.7 2 2 .7-2 .7L5 18.4l-.7-2-2-.7 2-.7L5 13z"/></svg>',
  rocket: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c4 2 6 6 6 10l-2 3H8l-2-3c0-4 2-8 6-10zm0 13a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-5 3 1.5 4h7L17 18H7z"/></svg>',
  lock: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1zm-3 0h-4V7a2 2 0 0 1 4 0v2z"/></svg>',
  family: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M7 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm10 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3zM7 13c-2.7 0-5 1.3-5 3v3h10v-3c0-1.7-2.3-3-5-3zm10 0c-.6 0-1.2.1-1.7.2 1 .9 1.7 2 1.7 3.3V19h5v-3c0-1.7-2.3-3-5-3z"/></svg>',
  shield: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1 3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5l-9-4z"/></svg>',
  cookie: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5zM8 11a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm8 3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm-4 3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"/></svg>',
  help: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 17h-2v-2h2v2zm1.8-7.4-.9.9c-.6.6-.9 1-.9 2.1h-2v-.5c0-.8.3-1.5.9-2.1l1.2-1.2a1.8 1.8 0 1 0-3.1-1.3H8a4 4 0 1 1 6.8 2.1z"/></svg>',
  copy: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 5.5v.6c1.2.3 2 1.2 2 2.4h-2c0-.6-.4-1-1-1s-1 .3-1 .8.5.7 1.5 1c1.4.4 2.5 1 2.5 2.4 0 1.2-.9 2.1-2 2.4v.6h-2v-.6c-1.3-.3-2.2-1.3-2.2-2.6h2c0 .7.5 1.2 1.2 1.2s1.1-.4 1.1-.9-.5-.8-1.6-1.1c-1.3-.4-2.4-1-2.4-2.3 0-1.2.9-2.1 2-2.3v-.6h1z"/></svg>',
  child: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm-4 8h8a2 2 0 0 1 2 2v3h-2v7h-2v-7h-4v7H8v-7H6v-3a2 2 0 0 1 2-2z"/></svg>',
  support: '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a8 8 0 0 0-8 8v4a4 4 0 0 0 4 4h1v-7H6v-1a6 6 0 0 1 12 0v1h-3v7h3a4 4 0 0 0 4-4v-4a8 8 0 0 0-8-8z"/></svg>',
  phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8a15.5 15.5 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.2 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.3.2 2.5.6 3.6a1 1 0 0 1-.2 1l-2.3 2.2z"/></svg>',
  user: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5zm0 2c-4 0-8 2-8 5v2h16v-2c0-3-4-5-8-5z"/></svg>',
  edit: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M3 17.3V21h3.7L18 9.7 14.3 6 3 17.3zM20.7 6.3a1 1 0 0 0 0-1.4l-1.6-1.6a1 1 0 0 0-1.4 0L16.3 4.7 20 8.4l.7-.7z"/></svg>',
};

const CSS = `
.wrap{max-width:1000px;margin:0 auto;padding:24px 14px 0}
.pill2{display:inline-flex;align-items:center;gap:8px;border:1px solid rgba(0,229,255,.35);background:rgba(0,229,255,.10);color:#0284C7;padding:7px 16px;border-radius:99px;font-weight:800;font-size:12.5px}
html[data-theme=dark] .pill2{color:#00E5FF}
.pill2.g{border-color:rgba(16,185,129,.35);background:rgba(16,185,129,.12);color:#059669}
html[data-theme=dark] .pill2.g{color:#34D399}
.ctr{text-align:center}
.h1{font-size:23px;font-weight:900;line-height:1.4;margin:16px 0 10px}
.lead{max-width:740px;margin:0 auto;color:var(--mut2);font-size:14px;line-height:1.85}
.sect{margin-top:32px}
.h2{font-size:19px;font-weight:900;margin:0 0 4px}
.h2s{color:var(--mut);font-size:13px;margin:0 0 16px}
.crd{background:var(--card);border:1px solid var(--bd);border-radius:18px;padding:18px}
.me{display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center}
.me .av{width:112px;height:112px;border-radius:50%;padding:3px;background:linear-gradient(135deg,#00E5FF,#0284C7);box-shadow:0 6px 22px rgba(0,229,255,.3);flex:none}
.me .av img{width:100%;height:100%;border-radius:50%;object-fit:cover;object-position:top;display:block;background:#070B14}
.me .nm{display:flex;align-items:center;gap:8px;justify-content:center;flex-wrap:wrap}
.me .nm b{font-size:21px;font-weight:900}
.bdg{background:rgba(16,185,129,.15);color:#059669;border:1px solid rgba(16,185,129,.3);border-radius:6px;padding:2px 8px;font-size:11px;font-weight:800}
html[data-theme=dark] .bdg{color:#34D399}
.me .rl{color:var(--p);font-weight:800;font-size:13px;margin-top:4px}
.me p{margin:10px 0 0;color:var(--mut2);font-size:14px;line-height:1.85}
@media(min-width:760px){.me{flex-direction:row;text-align:right;align-items:center;gap:26px}.me .nm{justify-content:flex-start}.me .av{width:140px;height:140px}}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:14px 8px;background:var(--bg);border:1px solid var(--bd);border-radius:18px;padding:16px}
.stats div{text-align:center}
.stats svg{color:var(--p);margin:0 auto 4px}
.stats b{display:block;font-size:19px;font-weight:900}
.stats span{font-size:12px;color:var(--mut)}
@media(min-width:760px){.stats{grid-template-columns:repeat(4,1fr);padding:22px}}
.gr{display:grid;gap:12px}
@media(min-width:760px){.gr.two{grid-template-columns:1fr 1fr}}
.pil{display:flex;gap:14px;align-items:flex-start;background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:18px}
.pil .ic{flex:none;width:46px;height:46px;border-radius:13px;display:grid;place-items:center}
.pil b{display:block;font-size:15px;font-weight:800;margin-bottom:4px}
.pil p{margin:0;font-size:13px;line-height:1.7;color:var(--mut2)}
.stp{display:flex;flex-direction:column;gap:2px;background:var(--bg);border:1px solid var(--bd);border-radius:16px;padding:16px}
.stp i{font-style:normal;font-family:system-ui,sans-serif;font-weight:900;color:var(--p);font-size:20px}
.stp b{font-size:14.5px;font-weight:800;margin-top:6px}
.stp span{font-size:12.5px;color:var(--mut);line-height:1.6}
.cta{background:linear-gradient(135deg,#0F2D6B,#0F172A);border:1px solid rgba(0,229,255,.4);border-radius:20px;padding:22px;color:#fff;margin-top:32px}
html[data-theme=light] .cta{background:linear-gradient(135deg,#E0F2FE,#fff);color:var(--ink)}
.cta b{display:block;font-size:18px;font-weight:900;line-height:1.5}
.cta p{margin:6px 0 16px;font-size:13px;line-height:1.7;opacity:.85}
.btn2{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:12px;padding:12px 20px;font-weight:800;font-size:14px;border:0}
.btn2.cy{background:var(--cy);color:#070B14}
.btn2.wa{background:transparent;border:1.6px solid #25D366;color:#1FA855}
.btns{display:flex;flex-wrap:wrap;gap:10px}
.ch{display:flex;gap:12px;align-items:flex-start;background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:16px;margin-bottom:12px}
.ch .ic{flex:none;width:42px;height:42px;border-radius:12px;display:grid;place-items:center;color:#fff}
.ch b{display:block;font-size:14.5px;font-weight:800}
.ch p{margin:2px 0 10px;font-size:12.5px;color:var(--mut2);line-height:1.65}
.ch a{font-weight:800;font-size:13px}
.note{display:flex;gap:10px;align-items:center;background:var(--bg);border:1px solid var(--bd);border-radius:14px;padding:14px;font-size:12.5px;color:var(--mut2);line-height:1.6}
.note svg{flex:none;color:#F59E0B}
.fld{margin-bottom:14px}
.lbl{display:block;font-size:13px;font-weight:800;margin-bottom:6px}
.inp,.sel,.ta{width:100%;background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:12px 14px;font-family:inherit;font-size:14px;color:var(--ink)}
.inp:focus,.sel:focus,.ta:focus{outline:2px solid rgba(0,229,255,.5);outline-offset:1px}
.ta{min-height:104px;resize:vertical}
.snd{width:100%;height:48px;border:0;border-radius:12px;background:var(--cy);color:#070B14;font-weight:800;font-size:15px;display:flex;align-items:center;justify-content:center;gap:8px}
.snd:disabled{opacity:.7}
.er{color:#EF4444;font-size:12.5px;font-weight:700;margin:0 0 10px}
.ok{background:rgba(16,185,129,.10);border:1px solid rgba(16,185,129,.35);border-radius:16px;padding:18px}
.ok b{display:block;font-size:15px;font-weight:900;color:#059669;margin-bottom:6px}
html[data-theme=dark] .ok b{color:#34D399}
.ok p{margin:0 0 12px;font-size:13.5px;line-height:1.75;color:var(--mut2)}
.hls{display:grid;gap:10px;background:var(--bg);border:1px solid var(--bd);border-radius:18px;padding:16px}
.hls div{display:flex;gap:12px;align-items:center}
.hls svg{flex:none;color:var(--p)}
.hls b{display:block;font-size:13.5px;font-weight:800}
.hls span{font-size:12px;color:var(--mut)}
@media(min-width:760px){.hls{grid-template-columns:repeat(3,1fr);padding:20px}}
.pol{background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:18px;margin-bottom:12px}
.pol .hd{display:flex;gap:12px;align-items:center;margin-bottom:10px}
.pol .ic{flex:none;width:42px;height:42px;border-radius:12px;display:grid;place-items:center}
.pol b{font-size:15px;font-weight:800;line-height:1.5}
.pol p{margin:0;font-size:13.5px;line-height:1.85;color:var(--mut2)}
@media(min-width:900px){.h1{font-size:31px}.wrap{padding-top:34px}}
`;

// ---------------------------------------------------------------- about
function aboutBody(host) {
  const av = `<img src="${thumb('assets/images/islam.webp')}" onerror="this.onerror=null;this.src='${original('assets/images/islam.webp')}'" alt="م. إسلام عاطف" width="140" height="140" loading="eager" fetchpriority="high">`;
  const stats = [
    ['users', '+209,000', 'طالب ومتعلم مستفيد'],
    ['clock', '+10 سنوات', 'خبرة برمجية وهندسية'],
    ['book', '8 مسارات', 'مناهج متخصصة للأطفال'],
    ['star', '4.9 / 5.0', 'تقييم أولياء الأمور والطلاب'],
  ];
  const pillars = [
    ['brain', '#00E5FF', 'الفهم من البداية (First Principles)', 'لا نكتفي بتعليم ماذا يكتب الطفل، بل كيف يفكر المعالج وكيف تتحول الكهرباء إلى أفكار وحسابات منطقية.'],
    ['tree', '#818CF8', 'التفكير الخوارزمي وحل المسائل', 'تنمية المنطق التحليلي وتفكيك المشكلات الكبيرة إلى خطوات برمجية صغيرة ومرتبة بدقة.'],
    ['spark', '#F59E0B', 'مواكبة ثورة الذكاء الاصطناعي 2027', 'تدريب عملي على وكلاء الذكاء الاصطناعي (AI Agents)، تعلم الآلة، وبناء تطبيقات تتفاعل بذكاء.'],
    ['rocket', '#10B981', 'مشاريع حقيقية وبناء محفظة أعمال', 'كل طالب يخرج من كل مرحلة بألعاب وتطبيقات وبرامج كاملة صممها ونفذها بنفسه ويفخر بها.'],
  ];
  const steps = [
    ['01', 'عالم الكمبيوتر', 'فهم كيف تعمل الحواسيب والإنترنت والعتاد البرمجي.'],
    ['02', 'التفكير المنطقي', 'تعلم الخوارزميات وحل المسائل وبناء الألعاب.'],
    ['03', 'لغات البرمجة الحقيقية', 'كتابة كود بايثون وهياكل البيانات وبناء البرامج.'],
    ['04', 'مشاريع الذكاء الاصطناعي', 'توظيف نماذج الـ AI وبناء حلول ذكية تواكب المستقبل.'],
  ];
  return `<style>${CSS}</style>
<main class="wrap">
<div class="ctr"><span class="pill2">${I.ok} أكاديمية ومنصة Eslam Atef | Code &amp; AI</span>
<h1 class="h1">نبني عقول الغد البرمجية.. ونصنع رواد الذكاء الاصطناعي</h1>
<p class="lead">رسالتنا في أكاديمية إسلام عاطف هي تحويل شغف الأطفال والشباب من مجرد مستهلكين للتقنية إلى مبرمجين ومبتكرين قادرين على فهم الكمبيوتر وبناء أنظمة ذكاء اصطناعي حقيقية خطوة بخطوة من الصفر حتى الاحتراف.</p></div>

<div class="crd me sect"><div class="av">${av}</div><div>
<div class="nm"><b>م. إسلام عاطف</b><span class="bdg">مؤسس الأكاديمية</span></div>
<div class="rl">مهندس برمجيات • محاضر علوم حاسب وذكاء اصطناعي للأجيال القادمة</div>
<p>أؤمن بأن البرمجة ليست مجرد كتابة سطور كود، بل هي مهارة التفكير المنطقي وحل المشكلات وصناعة المستقبل. هدفي في هذه الأكاديمية أن ينشأ أطفالنا وشبابنا على الفهم العميق لأسس التكنولوجيا وكيف تفكر الحواسيب، وبناء مشاريع حقيقية تواكب ثورة الذكاء الاصطناعي لسنة 2027 وما بعدها، بكل شغف واحترافية.</p>
</div></div>

<div class="stats sect">${stats.map(([i, n, l]) => `<div>${I[i]}<b>${n}</b><span>${l}</span></div>`).join('')}</div>

<section class="sect"><h2 class="h2">ركائز ومبادئ الأكاديمية</h2><p class="h2s">المعايير الهندسية والتربوية التي نبني عليها كل حصة وتطبيق عملي.</p>
<div class="gr two">${pillars.map(([i, c, t, d]) => `<div class="pil"><div class="ic" style="background:${c}1F;color:${c}">${I[i]}</div><div><b>${t}</b><p>${d}</p></div></div>`).join('')}</div></section>

<section class="sect"><h2 class="h2">رحلة الطالب معنا خطوة بخطوة</h2><p class="h2s">مسار مدروس بعناية ينتقل بالطفل تدريجياً دون تعقيد أو ملل.</p>
<div class="gr two">${steps.map(([s, t, d]) => `<div class="stp"><i>${s}</i><b>${t}</b><span>${d}</span></div>`).join('')}</div></section>

<div class="cta"><b>جاهز تبدأ رحلة البرمجة والذكاء الاصطناعي؟</b><p>تصفح الكورسات المتاحة أو تواصل مع م. إسلام عاطف وفريق الأكاديمية مباشرة.</p>
<div class="btns"><a class="btn2 cy" href="/courses">تصفح الكورسات </a><a class="btn2 wa" href="https://wa.me/201100665674" target="_blank" rel="noopener">محادثة واتساب </a></div></div>
</main>`;
}

// -------------------------------------------------------------- contact
const TYPES = [
  'استفسار عن كورس البرمجة والذكاء الاصطناعي للأطفال',
  'استفسار عن كورس الخوارزميات وحل المشكلات',
  'استفسار عن كورس بايثون لليافعين',
  'طلب تدريب خاص أو جلسة استشارية فردية',
  'دعم فني أو مشكلة في الحساب',
  'أخرى',
];

const FORM_JS = `(function(){var f=document.getElementById('cf');if(!f)return;
function v(n){var e=f.querySelector('[name="'+n+'"]');return e?e.value.trim():''}
f.onsubmit=function(ev){ev.preventDefault();
var name=v('name'),phone=v('phone'),email=v('email'),type=f.querySelector('[name="type"]').value,msg=v('message');
var er=document.getElementById('fe'),ok=document.getElementById('fo'),b=document.getElementById('cs');
if(!name||!phone||!msg){er.textContent='يرجى كتابة الاسم ورقم الهاتف ونص الرسالة';er.hidden=false;return}
er.hidden=true;b.disabled=true;b.textContent='جارٍ الإرسال...';
fetch('/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name,phone:phone,email:email,type:type,message:msg})})
.then(function(r){return r.json()}).then(function(j){
if(!j||!j.ok)throw new Error('fail');
var t=document.getElementById('ftxt');if(t)t.textContent=name;
var w=document.getElementById('fwa');if(w)w.href='https://wa.me/201100665674?text='+encodeURIComponent('مرحباً أستاذ إسلام، أنا '+name+'، أرسلت استفساراً بخصوص ('+type+'):\\n'+msg);
f.hidden=true;ok.hidden=false;
}).catch(function(){er.textContent='تعذر إرسال الرسالة الآن. جرّب مرة أخرى أو تواصل معنا على واتساب.';er.hidden=false;b.disabled=false;b.textContent='إرسال الرسالة الآن '})};
})();`;

function contactBody(host) {
  const chans = [
    ['#25D366', 'chat', 'محادثة واتساب سريعة ومباشرة', 'الرد المباشر مع م. إسلام عاطف وفريق الأكاديمية للاستفسارات العاجلة.', 'https://wa.me/201100665674', 'تواصل عبر واتساب الآن '],
    ['#0088CC', 'send', 'قناة ومجتمع الأكاديمية على تيليجرام', 'انضم لمتابعة جديد الكورسات، الشروحات المجانية، وروابط المحاضرات.', 'https://t.me/EslamAtefOfficial', 'الانضمام لقناة تيليجرام '],
    ['#0284C7', 'mail', 'البريد الإلكتروني الرسمي', 'للمراسلات الرسمية والشراكات: islamatef01016834012@gmail.com', 'mailto:islamatef01016834012@gmail.com', 'إرسال بريد إلكتروني '],
  ];
  return `<style>${CSS}</style>
<main class="wrap">
<div class="ctr"><span class="pill2">${I.chat} قنوات التواصل والدعم الفني المباشر</span>
<h1 class="h1">يسعدنا تواصلك دائماً.. نحن هنا للإجابة على كافة تساؤلاتك</h1>
<p class="lead">سواء كنت ولي أمر ترغب في تسجيل طفلك، أو طالباً تسأل عن محتوى دورة، تواصل معنا بأسرع وسيلة تفضلها وسنكون سعداء بمساعدتك فوراً.</p></div>

<div class="gr sect" style="gap:18px">
<div>
${chans.map(([c, i, t, d, h, b]) => `<div class="ch"><div class="ic" style="background:${c}">${I[i]}</div><div><b>${t}</b><p>${d}</p><a href="${h}" target="_blank" rel="noopener" style="color:${c}">${b}</a></div></div>`).join('')}
<div class="note">${I.clock}<span>نضمن الرد على جميع الاستفسارات والرسائل في أقل من ساعتين خلال أوقات العمل.</span></div>
</div>

<div class="crd">
<div style="display:flex;gap:10px;align-items:center;margin-bottom:6px"><span style="color:var(--p)">${I.edit}</span><b style="font-size:16px">أرسل استفسارك أو طلبك مباشرة</b></div>
<p style="margin:0 0 18px;font-size:12.5px;color:var(--mut)">املأ البيانات وسيقوم فريق الأكاديمية بمتابعة طلبك والرد فوراً.</p>
<form id="cf" novalidate>
<div class="fld"><label class="lbl" for="cn">الاسم بالكامل (أو اسم ولي الأمر)</label><input class="inp" id="cn" name="name" type="text" placeholder="مثال: أحمد عبد الله" autocomplete="name"></div>
<div class="fld"><label class="lbl" for="cp">رقم الهاتف / واتساب</label><input class="inp" id="cp" name="phone" type="tel" inputmode="tel" placeholder="مثال: 01012345678" autocomplete="tel"></div>
<div class="fld"><label class="lbl" for="ce">البريد الإلكتروني (اختياري)</label><input class="inp" id="ce" name="email" type="email" placeholder="example@gmail.com" autocomplete="email"></div>
<div class="fld"><label class="lbl" for="ct">نوع الاستفسار أو الدورة</label><select class="sel" id="ct" name="type">${TYPES.map((t) => `<option>${esc(t)}</option>`).join('')}</select></div>
<div class="fld"><label class="lbl" for="cm">نص الرسالة أو الاستفسار بالتفصيل</label><textarea class="ta" id="cm" name="message" placeholder="اكتب رسالتك أو أسئلتك هنا..."></textarea></div>
<p class="er" id="fe" hidden></p>
<button class="snd" id="cs" type="submit">إرسال الرسالة الآن </button>
</form>
<div class="ok" id="fo" hidden><b>تم استلام رسالتك بنجاح! </b><p>شكراً لتواصلك معنا يا <span id="ftxt"></span>. تم تسجيل رسالتك بنجاح، وسيتواصل معك م. إسلام عاطف أو فريق العمل في أقرب وقت عبر واتساب.</p><a class="btn2 wa" id="fwa" href="https://wa.me/201100665674" target="_blank" rel="noopener">المتابعة على واتساب فوراً</a></div>
</div>
</div>
</main>`;
}

// -------------------------------------------------------------- privacy
function privacyBody(host) {
  const hl = [
    ['lock', 'تشفير كامل', 'بياناتك محمية ومشفرة'],
    ['family', 'بيئة آمنة للأطفال', 'خالية من الإعلانات تماماً'],
    ['shield', 'خصوصية تامة', 'لا نبيع أي بيانات لأطراف خارجية'],
  ];
  const pols = [
    ['shield', '#00E5FF', '1. مقدمة وقبول الشروط العامة', 'أهلاً بك في منصة Eslam Atef | Code & AI. باستخدامك لهذا الموقع أو تسجيلك في أي من دوراتنا أو برامجنا التدريبية، فإنك تقر وتوافق على الالتزام بجميع بنود هذه الاتفاقية. نحن ملتزمون بتوفير بيئة تعليمية آمنة، احترافية، ومحفزة تضمن أعلى معايير الجودة والشفافية.'],
    ['child', '#F59E0B', '2. حماية خصوصية الأطفال وبيانات القُصّر (أولوية قصوى)', 'نظراً لأن منصتنا موجهة بشكل أساسي للأطفال واليافعين، فإننا نطبق أقصى معايير حماية خصوصية الأطفال الدولية (بما يتوافق مع مبادئ COPPA). لا نقوم بجمع أي معلومات شخصية غير ضرورية، ولا نطلب صوراً شخصية إلزامية، ويكون تسجيل الطلاب تحت إشراف وعلم ولي الأمر لضمان تجربة تعليمية آمنة ومحمية بالكامل.'],
    ['copy', '#818CF8', '3. حقوق الملكية الفكرية والمحتوى التدريبي', 'جميع المحتويات المنشورة على الموقع من مقاطع فيديو، ملازم، أوراق عمل، شروحات برمجية، اختبارات تفاعلية، وتصاميم، هي ملكية فكرية حصرية لـ م. إسلام عاطف وأكاديمية Eslam Atef | Code & AI، ومحمية بموجب قوانين حقوق المؤلف لعام 2027. يمنع منعاً باتاً نسخ أو إعادة بيع أو استغلال المحتوى تجارياً بدون إذن كتابي مسبق.'],
    ['lock', '#10B981', '4. أمان الحسابات وبيانات الدخول', 'بيانات المرور والاشتراكات يتم حفظها وتشفيرها بأعلى معايير الأمان المعتمدة عالمياً عبر خوادم Firebase المشفرة. يتحمل المستخدم مسؤولية الحفاظ على سرية حسابه وعدم مشاركة بيانات الدخول مع أطراف أخرى، ونوصي دائماً باستخدام كلمة مرور قوية.'],
    ['cookie', '#38BDF8', '5. ملفات تعريف الارتباط والتخزين المحلي', 'يستخدم موقعنا تقنيات التخزين المحلي الآمنة (Local Storage) لحفظ تفضيلات المظهر (الوضع الليلي والنهاري) ومتابعة تقدم الطالب داخل الدروس والواجبات. لا نستخدم أي أدوات تتبع إعلانية ضارة أو تجسسية نهائياً.'],
    ['help', '#F43F5E', '6. التعديلات والتواصل والاستفسارات القانونية', 'يحق لإدارة المنصة تحديث هذه الشروط بما يواكب التطورات التقنية والتنظيمية. في حال وجود أي استفسار قانوني أو طلب خاص بالبيانات أو حذف الحساب، يمكنك التواصل مباشرة مع م. إسلام عاطف أو فريق الدعم الفني.'],
  ];
  return `<style>${CSS}</style>
<main class="wrap">
<div class="ctr"><span class="pill2 g">${I.shield} الوثائق القانونية والشروط الرسمية للأكاديمية</span>
<h1 class="h1">سياسة الاستخدام والخصوصية</h1>
<p class="lead" style="font-size:13px">تاريخ آخر تحديث واعتماد: عام 2027 • سارية على كافة المنصات التابعة لأكاديمية إسلام عاطف</p></div>

<div class="hls sect">${hl.map(([i, t, s]) => `<div>${I[i]}<span><b>${t}</b><span>${s}</span></span></div>`).join('')}</div>

<section class="sect">${pols.map(([i, c, t, d]) => `<div class="pol"><div class="hd"><div class="ic" style="background:${c}1F;color:${c}">${I[i]}</div><b>${t}</b></div><p>${d}</p></div>`).join('')}</section>

<div class="note sect" style="align-items:center;gap:14px;padding:18px">${I.support}
<span style="flex:1"><b style="display:block;font-size:14px;color:var(--ink)">هل لديك أي استفسار أو تساؤل بخصوص الشروط أو الخصوصية؟</b><span>فريقنا التقني وم. إسلام عاطف مستعدون للرد على استفسارك في أي وقت.</span></span>
<a class="btn2 wa" style="background:#25D366;color:#fff;border:0" href="https://wa.me/201100665674" target="_blank" rel="noopener">تواصل معنا</a></div>
</main>`;
}

// ---------------------------------------------------------------- handler

function appBody(host) {
  const ver = '2.0.0';
  const apk = 'https://github.com/enislamatefmohamed-stack/Eslamatef/releases/download/v2.0.0/4-CodeAI-2.0.0.apk';
  const feats = [
    ['book', '#00E5FF', 'نفس الموقع بالكامل', 'كل صفحات المنصة: الكورسات والدروس والمقالات والأدوات والألعاب والاختبارات — مفيش أي فرق بين التطبيق والموقع.'],
    ['rocket', '#10B981', 'تحديث تلقائي', 'أي جديد ينزل على الموقع يظهر في التطبيق على طول، والتطبيق نفسه بيقولك لو فيه نسخة أحدث ويحدّث نفسه من جواه.'],
    ['star', '#F59E0B', 'مجاني بالكامل', 'بدون أي دفع أو اشتراك أو إعلانات. تحميل مجاني للجميع.'],
    ['users', '#818CF8', 'دخول بحساب جوجل', 'تسجيل الدخول بحساب جوجل عادي، وتفضل مسجّل دخول بعد كده.'],
  ];
  const steps = [
    ['01', 'نزّل ملف التطبيق', 'اضغط زرار التحميل، ملف APK هينزل على الموبايل.'],
    ['02', 'اسمح بالتسطيب', 'لو ظهر تحذير «تطبيقات من مصادر غير معروفة» اسمح للمتصفح أو واتساب إنه يسطّب التطبيق.'],
    ['03', 'افتح وابدأ', 'أيقونة Code & AI هتظهر على الشاشة، افتحها وهتلاقي كل حاجة زي الموقع.'],
  ];
  return `<style>${CSS}</style>
<main class="wrap">
<div class="ctr"><span class="pill2">${I.ok} تطبيق الأندرويد</span>
<h1 class="h1">منصة Code &amp; AI على موبايلك.. تطبيق كامل</h1>
<p class="lead">نفس الموقع بكل صفحاته ودروسه وأدواته، جوه تطبيق سريع بيفتح على طول، ومجاني بالكامل بدون أي دفع أو اشتراك.</p></div>

<div class="crd sect" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:center;text-align:center">
<img src="/icons/Icon-192.png" alt="تطبيق Eslam Atef | Code &amp; AI" width="88" height="88" style="border-radius:22px;box-shadow:0 8px 24px rgba(2,132,199,.25)">
<div style="flex:1;min-width:200px;text-align:start">
<b style="display:block;font-size:18px;font-weight:900">Code &amp; AI — تطبيق الأندرويد</b>
<span style="color:var(--mut);font-size:13px;line-height:1.9;display:block">الإصدار ${ver} · 1.9 ميجا · أندرويد 5.0 وأحدث</span>
</div>
<a class="btn2 cy" href="${apk}" download style="text-decoration:none">${I.rocket} تحميل التطبيق (APK)</a>
</div>

<section class="sect"><h2 class="h2">ليه تنزّل التطبيق؟</h2><p class="h2s">كل حاجة موجودة في الموقع، بس على الشاشة الرئيسية بتاعة موبايلك.</p>
<div class="gr two">${feats.map(([i, c, t, d]) => `<div class="pil"><div class="ic" style="background:${c}1F;color:${c}">${I[i]}</div><div><b>${t}</b><p>${d}</p></div></div>`).join('')}</div></section>

<section class="sect"><h2 class="h2">التسطيب في ٣ خطوات</h2><p class="h2s">دقيقة واحدة ويبقى التطبيق جاهز على موبايلك.</p>
<div class="gr two">${steps.map(([n, t, d]) => `<div class="stp"><i>${n}</i><b>${t}</b><span>${d}</span></div>`).join('')}</div></section>

<section class="sect"><h2 class="h2">تحديثات التطبيق</h2><p class="h2s">مش محتاج تنزّل ملف جديد كل مرة.</p>
<div class="crd"><p style="margin:0;font-size:13.5px;line-height:1.9;color:var(--mut2)">التطبيق بيقرأ آخر إصدار منشور من المنصة أول ما يفتح. لو فيه نسخة أحدث، بيظهر لك زرار «تحديث الآن» وينزّل الملف ويسطّبه من جوه التطبيق. أول مرة بس هتحتاج تسمح للتطبيق إنه يسطّب تطبيقات من الإعدادات، وبعدها التحديثات بتمشي لوحدها.</p></div></section>

<div class="cta"><b>التطبيق مجاني بالكامل</b><p>بدون اشتراك ولا إعلانات. نزّله وابدأ من أي مكان.</p>
<a class="btn2 cy" href="${apk}" download style="text-decoration:none">${I.rocket} تحميل التطبيق (APK)</a></div>
</main>`;
}

let SEO0 = { pages: {} };
try { SEO0 = require('./seo.json'); } catch (e) { /* no overrides */ }
const seoPage = (x) => (SEO0.pages && SEO0.pages[x]) || {};

const PAGES = {
  about: { title: 'من نحن — رسالتنا ورؤيتنا | منصة إسلام عاطف', desc: 'أكاديمية إسلام عاطف | Code & AI: نبني عقول الغد البرمجية ونصنع رواد الذكاء الاصطناعي. رسالتنا، ركائزنا، ورحلة الطالب معنا خطوة بخطوة.', body: aboutBody },
  contact: { title: 'تواصل معنا — قنوات الدعم الفني المباشر | منصة إسلام عاطف', desc: 'تواصل مع م. إسلام عاطف وفريق أكاديمية Eslam Atef | Code & AI عبر واتساب أو تيليجرام أو البريد الإلكتروني، أو أرسل استفسارك مباشرة من النموذج.', body: contactBody },
  app: { title: 'تطبيق الأندرويد — منصة Code & AI على موبايلك', desc: 'نزّل تطبيق Eslam Atef | Code & AI للأندرويد: نفس الموقع بكل صفحاته ودروسه وأدواته، مجاني بالكامل، وبيحدّث نفسه تلقائيًا.', body: appBody },
  privacy: { title: 'سياسة الاستخدام والخصوصية | منصة إسلام عاطف', desc: 'سياسة الاستخدام والخصوصية لأكاديمية Eslam Atef | Code & AI: حماية خصوصية الأطفال، أمان الحسابات، حقوق الملكية الفكرية، والتخزين المحلي.', body: privacyBody },
};

const val = (s) => String(s == null ? '' : s).slice(0, 4000);

async function saveMessage(p) {
  const fields = {
    name: { stringValue: val(p.name) },
    phone: { stringValue: val(p.phone) },
    email: { stringValue: val(p.email) },
    inquiryType: { stringValue: val(p.type) },
    message: { stringValue: val(p.message) },
    status: { stringValue: 'جديد' },
    createdAt: { timestampValue: new Date().toISOString() },
  };
  const r = await fetch(`${DOCS}/contacts?key=${KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields }),
  });
  if (!r.ok) throw new Error('firestore ' + r.status);
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = '';
  if (typeof req.body === 'string') raw = req.body;
  else for await (const c of req) raw += c;
  try { return JSON.parse(raw || '{}'); } catch (e) { return {}; }
}

// /lessons and /curricula: the same page in the app (LessonsPage). The `lessons`
// collection is empty today, so this is the hero plus the same empty state.
const PLAY = '<svg width="46" height="46" viewBox="0 0 24 24" fill="currentColor"><path d="M4 3h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm16 3.5v11L17 15V9l3-2.5z"/></svg>';
async function lessonsBody(host) {
  let lessons = [];
  try { lessons = await list('lessons', ['title', 'courseId', 'courseTitle', 'number', 'youtubeUrl']); } catch (e) { lessons = []; }
  const live = lessons.filter((l) => l && l.title);
  const cards = live.length ? `<div class="sect"><div class="gr">${live.map((l) => `
    <a class="crd" href="/courses${l.courseId ? '/' + esc(l.courseId) : ''}">
      <b>${esc(l.title)}</b>
      <span>${esc(l.courseTitle || '')}</span>
    </a>`).join('')}</div></div>` : `
  <div class="sect"><div class="crd" style="text-align:center;padding:34px 18px">
    <div style="color:var(--mut);display:grid;place-items:center">${PLAY}</div>
    <h2 class="h2" style="margin:14px 0 6px">لا توجد دروس أو فيديوهات مضافة بعد</h2>
    <p class="lead" style="margin:0">يمكنك إضافة الدروس والفيديوهات من لوحة التحكم.</p>
  </div></div>`;

  return `<style>${CSS}</style><div class="wrap" style="min-height:calc(100dvh - 260px)">
  <div class="sect" style="margin-top:18px"><div class="crd" style="text-align:center;padding:26px 18px">
    <span class="pill2">مكتبة المناهج والشروحات التفاعلية</span>
    <h1 class="h1" style="margin:16px 0 0;line-height:1.5">مناهج دراسية وفيديوهات تعليمية مع شرح تفصيلي واختبار لكل درس</h1>
  </div></div>
  ${cards}
  <div class="sect"><div class="crd" style="padding:22px 18px">
    <h2 class="h2" style="margin:0 0 8px">إيه اللي في المناهج والدروس؟</h2>
    <p class="lead" style="margin:0 0 10px">الصفحة دي بتجمع الدروس المستقلة والمناهج الدراسية اللي مش جزء من كورس كامل: شرح مكتوب وفيديو لكل درس، واختبار قصير في الآخر عشان تتأكد إنك فهمت.</p>
    <ul style="margin:0 0 12px;padding-inline-start:20px;color:var(--mut2);line-height:2;font-size:14.5px">
      <li>مناهج ابتدائي وإعدادي في العربي والإنجليزي والرياضيات والعلوم والدراسات، وكل مادة ليها امتحانها التفاعلي في <a href="/exams">بنك الامتحانات</a>.</li>
      <li>دروس البرمجة والذكاء الاصطناعي للأطفال بتتدرج في كورسات كاملة على صفحة <a href="/courses">الكورسات</a>، من أول محاضرة لحد آخرها.</li>
      <li>كل درس بيقابله اختبار قصير في <a href="/quiz">اختبر نفسك</a>، ونتيجتك بتتسجل في حسابك.</li>
    </ul>
    <p class="lead" style="margin:0">بتدور على كورس كامل من أوله لآخره؟ ابدأ من <a href="/courses">الكورسات</a>. عايز تمتحن نفسك في مادة دراسية؟ <a href="/exams">بنك الامتحانات</a> فيه امتحانات كاملة بتصحيح فوري.</p>
  </div></div>
  </div>`;
}

module.exports = async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'eslamatef-sepia.vercel.app';
  const u = new URL(req.url || '/', 'https://' + host);
  const key = String((req.query && req.query.page) || u.searchParams.get('page') || '').toLowerCase();
  const pth = u.pathname.replace(/\/+$/, '');
  const name = (key === 'lessons' || key === 'curricula') ? key
    : (PAGES[key] ? key
    : (pth === '/contact' ? 'contact'
    : (pth === '/lessons' ? 'lessons' : (pth === '/curricula' ? 'curricula' : ''))));

  if (req.method === 'POST') {
    if (name !== 'contact') { res.statusCode = 405; return res.end('method'); }
    let p = {};
    try { p = await readBody(req); } catch (e) { p = {}; }
    const nm = val(p.name).trim(), ph = val(p.phone).trim(), mg = val(p.message).trim();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    if (!nm || !ph || !mg) { res.statusCode = 400; return res.end(JSON.stringify({ ok: false, error: 'missing' })); }
    try { await saveMessage(p); return res.end(JSON.stringify({ ok: true })); }
    catch (e) { res.statusCode = 502; return res.end(JSON.stringify({ ok: false, error: 'save' })); }
  }

  if (name === 'lessons' || name === 'curricula') {
    const body = await lessonsBody(host);
    const sp2 = seoPage('/' + name);
    return send(res, 200, page({ host, path: '/' + name, current: '', title: sp2.t || 'المناهج والدروس | Eslam Atef',
      description: sp2.d || 'مكتبة المناهج والشروحات التفاعلية: مناهج دراسية وفيديوهات تعليمية مع شرح تفصيلي واختبار لكل درس.', body }), CACHE);
  }

  if (!PAGES[name]) {
    return send(res, 404, page({ host, path: u.pathname, current: '', title: 'الصفحة غير موجودة', description: '',
      body: `<div style="max-width:600px;margin:60px auto;text-align:center;padding:0 16px"><h1 style="font-size:22px">الصفحة غير موجودة</h1><p><a class="btn2 cy" style="display:inline-flex;text-decoration:none" href="/">رجوع للرئيسية</a></p></div>` }), 'no-store');
  }
  const P = PAGES[name];
  const extra = name === 'contact' ? FORM_JS : '';
  return send(res, 200, page({
    host, path: `/${name}`, current: `/${name}`, title: P.title, description: P.desc,
    body: P.body(host), extraJs: extra,
  }), CACHE);
};

