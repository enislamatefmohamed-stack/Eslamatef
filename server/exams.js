// server/exams.js — the public «تعليم» section: the same four levels as the admin panel.
//   /exams                          → the seven grades
//   /exams/<grade>                  → that grade's five sections
//   /exams/<grade>/<section>        → what the grade has inside that section
//   /exams/<grade>/exams/<subject>  → the exam article, with «ابدأ الاختبار» at its end
// Everything shown comes from Firestore: the exams collection, and eduContent for the pieces
// pasted from the site. server/data/exams.json is only the grade/subject structure now.
let SEO0 = { pages: {} };
try { SEO0 = require('./seo.json'); } catch (err) { /* no overrides */ }
const seoPage = (p) => (SEO0.pages && SEO0.pages[p]) || {};
const { esc, page, send, CACHE } = require('../api/_lib/site');
const { sanitizeHtml, textOf } = require('../api/_lib/sanitize');
const DATA = require('./data/exams.json');

const CSS = `
.wrap{max-width:1000px;margin:0 auto;padding:20px 14px 0}
.pill2{display:inline-flex;align-items:center;gap:8px;border:1px solid rgba(0,229,255,.35);background:rgba(0,229,255,.10);color:#0284C7;padding:7px 16px;border-radius:99px;font-weight:800;font-size:12.5px}
html[data-theme=dark] .pill2{color:#00E5FF}
.pill2.g{border-color:rgba(16,185,129,.35);background:rgba(16,185,129,.12);color:#059669}
html[data-theme=dark] .pill2.g{color:#34D399}
.ctr{text-align:center}
.h1{font-size:24px;font-weight:900;line-height:1.45;margin:14px 0 10px}
.lead{max-width:660px;margin:0 auto;color:var(--mut);font-size:13.5px;line-height:1.9}
/* level 1: the grades */
.gcards{display:grid;grid-template-columns:1fr;gap:12px;margin-top:20px}
@media(min-width:640px){.gcards{grid-template-columns:1fr 1fr}}
@media(min-width:980px){.gcards{grid-template-columns:1fr 1fr 1fr}}
.gc{display:flex;align-items:center;gap:12px;background:var(--card);border:1.2px solid var(--bd);border-radius:18px;padding:16px 14px;box-shadow:0 6px 14px rgba(15,23,42,.05);transition:.15s}
.gc:hover{border-color:var(--cy);transform:translateY(-2px)}
.gcn{flex:none;width:42px;height:42px;border-radius:13px;display:grid;place-items:center;background:var(--hov);color:var(--p);font-weight:900;font-size:17px;font-family:system-ui,sans-serif}
.gct{flex:1;min-width:0}
.gct b{display:block;font-size:16px;font-weight:900;line-height:1.3}
.gct i{display:block;font-style:normal;margin-top:3px;font-size:11.5px;font-weight:700;color:var(--mut)}
.gca{flex:none;font-size:12.5px;font-weight:800;color:var(--p);white-space:nowrap}
/* level 2: the subjects of one grade */
.scs{display:grid;grid-template-columns:1fr;gap:10px;margin-top:20px}
@media(min-width:700px){.scs{grid-template-columns:1fr 1fr}}
.sc{position:relative;overflow:hidden;display:flex;align-items:center;gap:12px;background:var(--card);border:1.2px solid var(--bd);border-radius:16px;padding:14px;box-shadow:0 6px 14px rgba(15,23,42,.05);transition:.15s}
.sc:before{content:"";position:absolute;inset-inline-start:0;top:0;bottom:0;width:3px;background:var(--c)}
.sc:hover{border-color:var(--c)}
.scm{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--soft);color:var(--c);font-weight:900;font-size:14px;line-height:1}
.sct{flex:1;min-width:0}
.sct b{display:block;font-size:16px;font-weight:900;line-height:1.3}
.sct i{display:block;font-style:normal;margin-top:3px;font-size:11.5px;font-weight:700;color:var(--mut)}
.sca{flex:none;font-size:12.5px;font-weight:800;color:var(--p);white-space:nowrap}
/* closing note */
.cta{background:linear-gradient(135deg,#0F2D6B,#0F172A);border:1px solid rgba(0,229,255,.4);border-radius:20px;padding:22px;color:#fff;margin-top:30px}
html[data-theme=light] .cta{background:linear-gradient(135deg,#E0F2FE,#fff);color:var(--ink)}
.cta b{display:block;font-size:17px;font-weight:900;line-height:1.5}
.cta p{margin:6px 0 0;font-size:13px;line-height:1.8;opacity:.85}
/* shared bits: breadcrumbs, article page, buttons */
.crumb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12.5px;font-weight:700;color:var(--mut)}
.crumb a{color:var(--p)}
.sect{margin-top:28px}
.h2{font-size:19px;font-weight:900;margin:0 0 4px}
.h2s{color:var(--mut);font-size:13px;margin:0 0 16px}
.crd{background:var(--card);border:1px solid var(--bd);border-radius:18px;padding:18px}
.gr{display:grid;gap:12px}
@media(min-width:760px){.gr.two{grid-template-columns:1fr 1fr}}
.stp{display:flex;flex-direction:column;gap:2px;background:var(--bg);border:1px solid var(--bd);border-radius:16px;padding:16px}
.stp i{font-style:normal;font-family:system-ui,sans-serif;font-weight:900;color:var(--p);font-size:20px}
.stp b{font-size:14.5px;font-weight:800;margin-top:6px}
.stp span{font-size:12.5px;color:var(--mut);line-height:1.6}
.btn2{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:12px;padding:12px 20px;font-weight:800;font-size:14px;border:0}
.btn2.cy{background:var(--cy);color:#070B14}
.btn2.ol{background:transparent;border:1.6px solid var(--bd);color:var(--ink)}
.btns{display:flex;flex-wrap:wrap;gap:10px}
.start{display:block;width:100%;text-align:center;background:var(--cy);color:#070B14;border-radius:14px;padding:16px 20px;font-weight:900;font-size:16px;box-shadow:0 0 22px rgba(0,229,255,.35);margin-top:14px}
.start:hover{background:var(--pl)}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:14px 8px;background:var(--bg);border:1px solid var(--bd);border-radius:18px;padding:16px;margin-top:18px}
.stats div{text-align:center}
.stats b{display:block;font-size:19px;font-weight:900}
.stats span{font-size:12px;color:var(--mut)}
@media(min-width:760px){.stats{grid-template-columns:repeat(4,1fr);padding:22px}}
.xl{display:flex;justify-content:space-between;gap:10px;align-items:center;background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:11px 14px;font-size:13px;font-weight:700}
.xl i{font-style:normal;font-size:12px;font-weight:800;color:var(--p);flex:none}
ul.tips{margin:0;padding-inline-start:18px;color:var(--mut2);font-size:13.5px;line-height:1.9}
@media(min-width:900px){.h1{font-size:32px}.wrap{padding-top:30px}}
.edus{display:grid;grid-template-columns:1fr;gap:14px;margin-top:20px}
.edu{background:var(--card);border:1.2px solid var(--bd);border-radius:18px;padding:18px;box-shadow:0 6px 14px rgba(15,23,42,.05)}
.edu .h2{margin:0 0 10px}
.edub{font-size:14px;line-height:1.9;color:var(--ink)}
.edub img{max-width:100%;height:auto;border-radius:12px}
.edub a{color:var(--p);font-weight:700}
.edub table{width:100%;border-collapse:collapse;font-size:13px}
.edub td,.edub th{border:1px solid var(--bd);padding:8px;text-align:right}
.edub ul,.edub ol{padding-inline-start:20px}
.edub .yt{position:relative;width:100%;padding-top:56.25%;border-radius:14px;overflow:hidden;background:#000;margin:10px 0}
.edub .yt iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:0}
.btn2[hidden]{display:none}
`;

const GRADES = DATA.grades;
const SUBJECTS = DATA.subjects;
// The section reads the build snapshot, never Firestore: scripts/snapshot.js copies the exams and
// the pasted pieces out of Firestore at build time, so a page view costs zero reads. The file copy
// answers only when the snapshot has no exams yet.
const SNAP = (() => { try { return require('./data/snapshot.json'); } catch (e) { return {}; } })();
// An exam document in Firestore keeps the whole definition (article, book, chapters, perAttempt)
// inside its `json` field. The snapshot copies the document, so the field is unpacked here: without
// it the page has no article to read. A document whose json does not parse keeps its own fields.
const parseExam = (e) => {
  if (!e || typeof e.json !== 'string' || !e.json) return e;
  try {
    const o = JSON.parse(e.json);
    return Object.assign({}, o, {
      _id: e._id, _updated: e._updated, hasFile: e.hasFile, order: e.order,
      file: e.file || o.file, grade: e.grade || o.grade, subject: e.subject || o.subject, term: e.term || o.term,
    });
  } catch (err) { return e; }
};
let EXAMS = (Array.isArray(SNAP.exams) && SNAP.exams.length ? SNAP.exams : DATA.exams).map(parseExam);
const refreshExams = async () => {};

// A subject's own colour and two-letter monogram, so a card is recognisable without a photo.
const SUB_STYLE = {
  english: ['إج', '#0284C7', 'rgba(2,132,199,.12)'],
  arabic: ['عر', '#7C3AED', 'rgba(124,58,237,.12)'],
  science: ['عل', '#0D9488', 'rgba(13,148,136,.12)'],
  math: ['ري', '#D97706', 'rgba(217,119,6,.14)'],
  social: ['در', '#4F46E5', 'rgba(79,70,229,.12)'],
};
const subStyle = (s) => SUB_STYLE[s] || ['•', 'var(--p)', 'var(--hov)'];
const fmt = (n) => Number(n || 0).toLocaleString('en-US');

const findGrade = (slug) => GRADES.find((g) => g.slug === slug) || null;
// An exam without its files in the repo is not served (the panel shows it as «قيد الإعداد»).
const serveOk = (e) => e.hasFile !== false;
const examsOf = (slug) => EXAMS.filter((e) => e.grade === slug && serveOk(e));
const examAt = (grade, subject) => EXAMS.find((e) => e.grade === grade && e.subject === subject && serveOk(e)) || null;
const examPath = (e) => `/exams/${e.grade}/exams/${e.subject}`;
const playUrl = (e) => `/exams/files/${e.file}.html?bank=${e.file}.json`;
const label = (e) => `${SUBJECTS[e.subject].name} — ${findGrade(e.grade).name}`;
const gradeName = (slug) => (findGrade(slug) || {}).name || slug;
const bankOf = (list) => list.reduce((a, e) => a + (Number(e.questions) || 0), 0);

// Exams whose player and bank files are not in the repo yet (the academy Drive folder was deleted).
// Their article stays readable; the start button is left out until the files are back, and the build
// checks every other exam's files before it publishes.
// Every exam bank and player is in the repo now, so nothing is withheld.
const NO_FILES = new Set([]);

const TOTAL_QUESTIONS = bankOf(EXAMS);

// The five sections, in the order they are shown, exactly like the admin panel.
const SECTIONS = [
  ['lessons', 'الدروس'],
  ['reviews', 'المراجعات'],
  ['books', 'الكتب'],
  ['exams', 'الاختبارات الإلكترونية'],
  ['ratings', 'التقييمات'],
];
const sectionLabel = (k) => (SECTIONS.find(([s]) => s === k) || ['', ''])[1];
const isSection = (k) => SECTIONS.some(([s]) => s === k);

// The pieces pasted from the site for one grade and one section, newest last.
const EDU = (Array.isArray(SNAP.eduContent) ? SNAP.eduContent : [])
  .filter((d) => d && d.html)
  .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
const eduOf = (slug, sec) => EDU.filter((d) => String(d.grade || '') === slug && String(d.section || '') === sec);

// Level 1 card: a grade, nothing inside it.
function gradeCard(g, i) {
  return `<a class="gc" href="/exams/${g.slug}"><span class="gcn">${i + 1}</span><span class="gct"><b>${esc(g.name)}</b><i>${esc(sectionLabel('exams'))} · ${esc(sectionLabel('lessons'))} · ${esc(sectionLabel('books'))}</i></span><span class="gca">افتح ←</span></a>`;
}

// How much is inside a section, for the card under the grade.
function secCount(g, sec) {
  if (sec === 'exams') {
    const n = examsOf(g.slug).length;
    return n ? `${fmt(n)} مواد` : '';
  }
  const n = eduOf(g.slug, sec).length;
  return n ? `${fmt(n)} عنصر` : '';
}

// Level 2: the grade's five sections and nothing else.
function sectionCard(g, sec, label, count) {
  return `<a class="sc" style="--c:var(--p);--soft:var(--hov)" href="/exams/${g.slug}/${sec}"><span class="scm">›</span><span class="sct"><b>${esc(label)}</b>${count ? `<i>${count}</i>` : ''}</span><span class="sca">افتح ←</span></a>`;
}

// Level 2 card: one subject of the grade; it opens the article, not the exam.
function subjectCard(e) {
  const s = subStyle(e.subject);
  return `<a class="sc" style="--c:${s[1]};--soft:${s[2]}" href="${examPath(e)}"><span class="scm">${s[0]}</span><span class="sct"><b>${esc(SUBJECTS[e.subject].name)}</b><i>بنك ${fmt(e.questions)} سؤال · ${PER_ATTEMPT} في المحاولة · ${ATTEMPT_MINUTES} دقيقة</i></span><span class="sca">المقال ←</span></a>`;
}

function indexBody() {
  return `<style>${CSS}</style>
<section class="wrap ctr" style="padding-bottom:0">
<span class="pill2">تعليم</span>
<h1 class="h1">تعليم — اختار صفك</h1>
</section>
<div class="wrap" style="padding-top:0">
<div class="gcards">${GRADES.map(gradeCard).join('')}</div>
</div>`;
}

function gradeBody(g) {
  return `<style>${CSS}</style><div class="wrap">
<div class="crumb"><a href="/">الرئيسية</a><span>›</span><a href="/exams">تعليم</a><span>›</span><span>${esc(g.name)}</span></div>
<div class="ctr sect" style="margin-top:16px">
<span class="pill2">${esc(g.name)}</span>
<h1 class="h1">${esc(g.name)}</h1>
<p class="lead" style="margin:10px auto 0">قسم ${esc(g.name)} فيه خمس حاجات: الدروس، المراجعات، الكتب، الاختبارات الإلكترونية، والتقييمات. كل قسم بيتفتح على مواد ${esc(g.name)} (${esc(examsOf(g.slug).map((e) => SUBJECTS[e.subject].name).join(' · ') || 'المواد')})، وبنك أسئلة ${esc(g.name)} فيه ${fmt(bankOf(examsOf(g.slug)))} سؤال.</p>
</div>
<div class="scs">${SECTIONS.map(([k, l]) => sectionCard(g, k, l, secCount(g, k))).join('')}</div>
<div class="sect btns"><a class="btn2 ol" href="/exams">كل الصفوف</a></div>
</div>`;
}

// One piece pasted from the site: its title, then its own HTML.
function eduCard(d) {
  const title = String(d.title || '').trim();
  return `<article class="edu">${title ? `<h2 class="h2">${esc(title)}</h2>` : ''}<div class="edub">${sanitizeHtml(d.html)}</div></article>`;
}


// Static copy for each section: the page must carry real text even before anything is pasted
// in, so Google and a first-time visitor both see what the section is for.
const SECTION_LEAD = (g, sec) => {
  const list = examsOf(g.slug);
  const map = {
    lessons: `دروس ${g.name}: شرح مبسط لكل مادة على المنصة، مرتب حسب المنهج، مع أمثلة محلولة وتمارين قصيرة في آخر كل درس.`,
    reviews: `مراجعات ${g.name}: ملخصات سريعة وأهم النقاط اللي بتتكرر في الامتحانات، مادة مادة، عشان تراجع في وقت قصير قبل الامتحان.`,
    books: `كتب ${g.name}: ملفات الكتاب المدرسي وملحقاته لكل مادة، تقدر تقراها أو تحملها وتذاكر منها.`,
    exams: `اختبارات ${g.name} الإلكترونية: ${fmt(list.length)} مادة، وبنك أسئلة فيه ${fmt(bankOf(list))} سؤال. كل محاولة بتجيب ${PER_ATTEMPT} سؤال في ${ATTEMPT_MINUTES} دقيقة، والأسئلة بتتغير من محاولة للتانية.`,
    ratings: `تقييمات ${g.name}: تقييمات قصيرة بتقيس مستوى الطالب في كل مادة، وبتوريك نقط القوة والضعف قبل الامتحان.`,
  };
  return map[sec] || `${sectionLabel(sec)} — ${g.name}.`;
};

// What the visitor finds in each section, in plain words: real information, not filler.
const SECTION_TIPS = (g, sec) => {
  const list = examsOf(g.slug);
  const subjects = list.map((e) => SUBJECTS[e.subject].name).join(' · ');
  const map = {
    lessons: [
      `الشرح مقسّم على مواد ${g.name}: ${subjects}.`,
      'كل درس بيبدأ بفكرة واحدة، وبعده مثال محلول وتمرين قصير.',
      'ترتيب الدروس ماشي على المنهج، فتقدر تبدأ من أول وحدة وتكمل.',
    ],
    reviews: [
      `مراجعة لكل مادة من مواد ${g.name}: ${subjects}.`,
      'أهم التعريفات والقوانين في نقاط قصيرة.',
      'أسئلة متوقعة في آخر كل مراجعة، وإجاباتها.',
    ],
    books: [
      `كتاب كل مادة من مواد ${g.name}: ${subjects}.`,
      'الملفات بصيغة تقدر تقراها على الموبايل أو تطبعها.',
      'الكتاب هو المرجع اللي بتتبني عليه المراجعات والاختبارات.',
    ],
    exams: [
      `بنك أسئلة لكل مادة من مواد ${g.name}: ${subjects}.`,
      `كل محاولة ${PER_ATTEMPT} سؤال في ${ATTEMPT_MINUTES} دقيقة، والأسئلة بتتغير من محاولة للتانية.`,
      'بعد كل محاولة بتشوف الإجابة الصح وشرحها، ودرجتك بتتحفظ في حسابك.',
    ],
    ratings: [
      `تقييم قصير لكل مادة من مواد ${g.name}: ${subjects}.`,
      'أسئلة قليلة بتقيس مستوى الطالب في وقت قصير.',
      'النتيجة بتوريك المادة اللي محتاجة مراجعة أكتر.',
    ],
  };
  return map[sec] || [];
};

// The grade's subjects, so every section page links to the articles that carry the content.
function subjectsBlock(g, sec) {
  if (sec === 'exams') return '';
  const list = examsOf(g.slug);
  if (!list.length) return '';
  return `<div class="sect"><h2 class="h2">مواد ${esc(g.name)}</h2><p class="h2s">اختار المادة تشوف المقال وبنك الأسئلة.</p><div class="scs">${list.map(subjectCard).join('')}</div></div>`;
}

// The other four sections of the same grade, so the page is never a dead end.
function sectionsBlock(g, sec) {
  const others = SECTIONS.filter(([k]) => k !== sec);
  return `<div class="sect"><h2 class="h2">أقسام ${esc(g.name)}</h2><div class="scs">${others.map(([k, l]) => `<a class="sc" style="--c:var(--p);--soft:var(--hov)" href="/exams/${g.slug}/${k}"><span class="scm">›</span><span class="sct"><b>${esc(l)}</b></span><span class="sca">افتح ←</span></a>`).join('')}</div></div>`;
}

function sectionBody(g, sec) {
  const label = sectionLabel(sec);
  const exams = sec === 'exams' ? examsOf(g.slug) : [];
  const items = eduOf(g.slug, sec);
  const addBtn = `<a class="btn2 cy add" id="eduAdd" href="/exams/${g.slug}/${sec}/add" hidden>+ إضافة</a>`;
  return `<style>${CSS}</style><div class="wrap">
<div class="crumb"><a href="/">الرئيسية</a><span>›</span><a href="/exams">تعليم</a><span>›</span><a href="/exams/${g.slug}">${esc(g.name)}</a><span>›</span><span>${esc(label)}</span></div>
<div class="sect" style="margin-top:16px">
<span class="pill2">${esc(g.name)} · ${esc(label)}</span>
<h1 class="h1">${esc(label)} — ${esc(g.name)}</h1>
<p class="lead" style="margin:10px auto 0">${esc(SECTION_LEAD(g, sec))}</p>
</div>
<div class="sect crd"><h2 class="h2">إيه اللي هتلاقيه هنا</h2><ul class="tips">${SECTION_TIPS(g, sec).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
${exams.length ? `<div class="scs">${exams.map(subjectCard).join('')}</div>` : ''}
${items.length ? `<div class="edus">${items.map(eduCard).join('')}</div>` : ''}
${subjectsBlock(g, sec)}
${sectionsBlock(g, sec)}
<div class="sect btns">${addBtn}<a class="btn2 ol" href="/exams/${g.slug}">رجوع ل${esc(g.name)}</a></div>
</div>`;
}

// The add form: paste HTML, it is scrubbed on the server and stored in Firestore.
function addBody(g, sec) {
  const label = sectionLabel(sec);
  return `<style>${CSS}
.frm{background:var(--card);border:1px solid var(--bd);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:12px}
.frm label{font-size:13px;font-weight:800;color:var(--ink);display:flex;flex-direction:column;gap:6px}
.frm input,.frm textarea{font-family:inherit;font-size:13.5px;padding:12px;border:1px solid var(--bd);border-radius:12px;background:var(--bg);color:var(--ink);width:100%}
.frm textarea{min-height:240px;direction:ltr;text-align:left;font-family:ui-monospace,Menlo,monospace;line-height:1.6}
.frm .msg{font-size:13px;font-weight:800;min-height:18px}
</style><div class="wrap">
<div class="crumb"><a href="/exams">تعليم</a><span>›</span><a href="/exams/${g.slug}">${esc(g.name)}</a><span>›</span><a href="/exams/${g.slug}/${sec}">${esc(label)}</a><span>›</span><span>إضافة</span></div>
<div class="sect" style="margin-top:16px">
<span class="pill2">إضافة · ${esc(g.name)} · ${esc(label)}</span>
<h1 class="h1">إضافة محتوى</h1>
</div>
<form class="frm" id="eduForm" data-grade="${g.slug}" data-section="${sec}">
<label>العنوان (اختياري)<input id="eduTitle" maxlength="200" placeholder="عنوان القطعة"></label>
<label>كود HTML<textarea id="eduHtml" placeholder="<p>...</p>" required></textarea></label>
<div class="btns"><button class="btn2 cy" type="submit">حفظ ونشر</button><a class="btn2 ol" href="/exams/${g.slug}/${sec}">إلغاء</a></div>
<div class="msg" id="eduMsg"></div>
</form>
</div>`;
}

const EDU_JS = `(function(){
var f=document.getElementById('eduForm');if(!f)return;
f.addEventListener('submit',function(e){e.preventDefault();
var msg=document.getElementById('eduMsg'),btn=f.querySelector('button');
var html=document.getElementById('eduHtml').value,title=document.getElementById('eduTitle').value;
if(!html.trim()){msg.textContent='اكتب HTML الأول';msg.style.color='#DC2626';return}
msg.textContent='بنحفظ…';msg.style.color='';
var u=(window.EA_AUTH&&window.EA_AUTH.user&&window.EA_AUTH.user())||(window.firebase&&firebase.auth&&firebase.auth().currentUser);
if(!u){msg.textContent='لازم تكون داخل بحساب إدارة';msg.style.color='#DC2626';return}
btn.disabled=true;
u.getIdToken().then(function(t){return fetch('/api/edu-save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:t,grade:f.getAttribute('data-grade'),section:f.getAttribute('data-section'),title:title,html:html})})})
.then(function(r){return r.json()}).then(function(j){
if(j&&j.ok){msg.textContent='اتحفظ ✓';msg.style.color='#059669';setTimeout(function(){location.href='/exams/'+f.getAttribute('data-grade')+'/'+f.getAttribute('data-section')},700)}
else{msg.textContent=(j&&j.error)||'فشل الحفظ';msg.style.color='#DC2626';btn.disabled=false}
}).catch(function(err){msg.textContent='فشل: '+err.message;msg.style.color='#DC2626';btn.disabled=false});});
})();`;

// The add button exists only after the server says this signed-in visitor may write this section.
const ADD_JS = `(function(){
var b=document.getElementById('eduAdd');if(!b)return;
function ask(u){
if(!u||typeof u.getIdToken!=='function')return;
u.getIdToken().then(function(t){return fetch('/api/whoami',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({idToken:t})})})
.then(function(r){return r.json()}).then(function(j){if(j&&j.edu===true)b.hidden=false}).catch(function(){});
}
if(window.EA_AUTH&&window.EA_AUTH.ready){window.EA_AUTH.ready(function(){ask(window.EA_AUTH.user())})}
else{var n=0,tm=setInterval(function(){n++;var u=window.firebase&&firebase.auth&&firebase.auth().currentUser;if(u){clearInterval(tm);ask(u)}else if(n>20)clearInterval(tm)},400)}
})();`;


// Every attempt is thirty questions out of the bank, fifteen minutes long — thirty seconds each.
// The player draws a fresh thirty every time it starts or restarts, so an exam can be retaken.
const PER_ATTEMPT = 30;
const ATTEMPT_MINUTES = 15;

// The stored article copy was written for a 25-question attempt. Every attempt now serves the whole
// bank, so the two sentences that promise a slice are rewritten to say so; nothing else is touched.
const fixArticleCopy = (a, e) => {
  const n = Number(e.questions) || 0;
  const rawTitle = String((a && a.title) || '');
  const stamp = `${PER_ATTEMPT} سؤال في ${ATTEMPT_MINUTES} دقيقة`;
  const title = rawTitle.includes(stamp) ? rawTitle : rawTitle.replace(/في \d+ دقيقة/g, `— ${stamp}`);
  const lead = String((a && a.lead) || '')
    .replace(/كل محاولة بتسحب \d+ سؤال منهم،|والاختبار بيعرض الأسئلة كلها في محاولة واحدة،/g, `وكل محاولة ${PER_ATTEMPT} سؤال من البنك،`)
    .replace(/والمدة \d+ دقيقة — يعني حوالي \d+ ثانية للسؤال/g, `والمدة ${ATTEMPT_MINUTES} دقيقة — يعني حوالي ${Math.round((ATTEMPT_MINUTES * 60) / PER_ATTEMPT)} ثانية للسؤال`);
  const tips = ((a && a.tips) || []).map((t) => String(t).replace(
    /كل محاولة \d+ سؤال في \d+ دقيقة \(حوالي \d+ ثانية للسؤال\)، والبنك فيه \d+ سؤال فكل محاولة غير اللي قبلها\.|\d+ سؤال في \d+ دقيقة \(حوالي \d+ ثانية للسؤال\)\./g,
    `${PER_ATTEMPT} سؤال في ${ATTEMPT_MINUTES} دقيقة (حوالي ${Math.round((ATTEMPT_MINUTES * 60) / PER_ATTEMPT)} ثانية للسؤال)، والبنك فيه ${n} سؤال فكل محاولة غير اللي قبلها.`
  ));
  return Object.assign({}, a, { title, lead, tips });
};

function articleBody(e) {
  const g = findGrade(e.grade);
  const a = fixArticleCopy(e.article, e);
  const steps = a.steps.map(([t, d], i) => `<div class="stp"><i>${i + 1}</i><b>${esc(t)}</b><span>${esc(d)}</span></div>`).join('');
  const chapters = e.chapters.length
    ? `<div class="sect">
<h2 class="h2">اللي بيغطيه الاختبار</h2>
<p class="h2s">${e.chapters.length} ${e.subject === 'english' ? 'وحدات' : 'دروس/فصول'} من ${esc(e.book)}، وعدد أسئلة البنك من كل واحدة:</p>
<div class="gr two">${e.chapters.map(([n, c]) => `<div class="xl"><span>${esc(n)}</span><i>${c} سؤال</i></div>`).join('')}</div>
</div>`
    : '';
  const tips = a.tips.map((t) => `<li>${esc(t)}</li>`).join('');
  return `<style>${CSS}</style><div class="wrap">
<div class="crumb"><a href="/">الرئيسية</a><span>›</span><a href="/exams">تعليم</a><span>›</span><a href="/exams/${g.slug}">${esc(g.name)}</a><span>›</span><span>${esc(SUBJECTS[e.subject].name)}</span></div>
<div class="sect" style="margin-top:18px">
<span class="pill2 g">مقال الاختبار</span>
<h1 class="h1">${esc(a.title)}</h1>
<p class="lead" style="margin:0">${esc(a.lead)}</p>
<div class="stats">
<div><b>${PER_ATTEMPT}</b><span>سؤال في المحاولة</span></div>
<div><b>${ATTEMPT_MINUTES}</b><span>دقيقة للمحاولة</span></div>
<div><b>تلقائي</b><span>تصحيح وكشف حلول</span></div>
</div>
</div>
<div class="sect">
<h2 class="h2">إزاي تحل الاختبار</h2>
<p class="h2s">خمس خطوات من أول ما تفتح الورقة لحد ما تراجع إجاباتك.</p>
<div class="gr two">${steps}</div>
</div>
${chapters}
<div class="sect">
<h2 class="h2">نصايح قبل ما تبدأ</h2>
<div class="crd"><ul class="tips">${tips}</ul></div>
</div>
<div class="cta"><b>${NO_FILES.has(e.file) ? 'الاختبار مش متاح دلوقتي' : 'جاهز تبدأ؟'}</b><p>${NO_FILES.has(e.file) ? `ملفات اختبار ${esc(SUBJECTS[e.subject].name)} مش موجودة على الموقع حالياً، والمقال فيه تفاصيله وطريقة حله.` : `${PER_ATTEMPT} سؤال في ${ATTEMPT_MINUTES} دقيقة من بنك ${fmt(e.questions)} سؤال، وكل محاولة غير اللي قبلها.`}</p>
${NO_FILES.has(e.file) ? '' : `<a class="start" href="${playUrl(e)}" target="_blank" rel="noopener">ابدأ الاختبار</a>`}
</div>
<div class="sect btns"><a class="btn2 ol" href="/exams/${g.slug}">رجوع لمواد ${esc(g.name)}</a></div>
</div>`;
}

module.exports = async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'eslamatef-sepia.vercel.app';
  const u = new URL(req.url || '/', 'https://' + host);
  const q = (k) => String((req.query && req.query[k]) || u.searchParams.get(k) || '').toLowerCase();
  const gradeSlug = q('grade');
  const subjectSlug = q('subject');
  const sectionSlug = q('section');
  // The old /exams/<grade>/<subject> links are indexed in Google, so they answer with a permanent
  // redirect to the article under the exams section instead of a second copy of the page.
  const legacySubject = !subjectSlug && SUBJECTS[sectionSlug] ? sectionSlug : '';
  const addFlag = q('add') === '1';

  if (!gradeSlug) {
    return send(res, 200, page({
      host, path: '/exams', current: '/exams',
      title: seoPage('/exams').t || 'تعليم — الدروس والمراجعات والكتب والاختبارات الإلكترونية والتقييمات | Eslam Atef',
      description: seoPage('/exams').d || 'قسم تعليم: اختار صفك، وبعدها الدروس أو المراجعات أو الكتب أو الاختبارات الإلكترونية أو التقييمات.',
      body: indexBody(),
    }), CACHE);
  }

  const g = findGrade(gradeSlug);
  if (!g) return notFound(res, host, u.pathname);

  if (legacySubject && examAt(g.slug, legacySubject)) {
    res.statusCode = 301;
    res.setHeader('Location', `/exams/${g.slug}/exams/${legacySubject}`);
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400');
    return res.end();
  }

  const asExam = subjectSlug && (sectionSlug === 'exams' || !isSection(sectionSlug)) ? examAt(g.slug, subjectSlug) : null;
  if (asExam) {
    const e = asExam;
    return send(res, 200, page({
      host, path: examPath(e), current: '/exams',
      title: `${fixArticleCopy(e.article, e).title} | Eslam Atef`,
      description: fixArticleCopy(e.article, e).lead.slice(0, 300),
      ld: {
        '@context': 'https://schema.org', '@type': 'Quiz',
        name: `${label(e)} — الترم الأول`, educationalLevel: g.name,
        numberOfQuestions: e.questions, timeRequired: `PT${ATTEMPT_MINUTES}M`,
        inLanguage: 'ar', url: `https://${host}${examPath(e)}`,
      },
      body: articleBody(e),
    }), CACHE);
  }

  if (!sectionSlug && subjectSlug) return notFound(res, host, u.pathname);

  if (!sectionSlug) {
    return send(res, 200, page({
      host, path: `/exams/${g.slug}`, current: '/exams',
      title: `${g.name} — تعليم | Eslam Atef`,
      description: `${g.name}: الدروس والمراجعات والكتب والاختبارات الإلكترونية والتقييمات.`,
      body: gradeBody(g),
    }), CACHE);
  }

  if (addFlag) {
    return send(res, 200, page({
      host, path: `/exams/${g.slug}/${sectionSlug}/add`, current: '/exams',
      title: `إضافة محتوى — ${g.name} · ${sectionLabel(sectionSlug)}`, description: '',
      body: addBody(g, sectionSlug), extraJs: EDU_JS, noFab: true, noindex: true,
    }), 'no-store');
  }

  return send(res, 200, page({
    host, path: `/exams/${g.slug}/${sectionSlug}`, current: '/exams',
    title: `${sectionLabel(sectionSlug)} — ${g.name} | Eslam Atef`,
    description: `${sectionLabel(sectionSlug)} ل${g.name} على منصة Eslam Atef | Code & AI.`,
    body: sectionBody(g, sectionSlug), extraJs: ADD_JS,
  }), 'no-store');
};

// The home page builds its exams block from the same data, so there is one source for it.
module.exports.refreshExams = refreshExams;
module.exports.EXAMS = EXAMS;
module.exports.NO_FILES = NO_FILES;
module.exports.GRADES = GRADES;
module.exports.SUBJECTS = SUBJECTS;
module.exports.playUrl = playUrl;
module.exports.examPath = examPath;
module.exports.fixArticleCopy = fixArticleCopy;
module.exports.label = label;

function notFound(res, host, path) {
  return send(res, 404, page({
    host, path, current: '/exams', title: 'الصفحة غير موجودة — تعليم', description: '',
    body: `<div style="max-width:600px;margin:60px auto;text-align:center;padding:0 16px"><h1 style="font-size:22px">الاختبار ده مش موجود</h1><p><a class="btn2 cy" style="display:inline-flex;text-decoration:none" href="/exams">رجوع لقسم تعليم</a></p></div>`,
  }), 'no-store');
}
