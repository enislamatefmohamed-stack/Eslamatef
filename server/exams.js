// server/exams.js — the «اختبارات» section: grades → subjects → one exam page with its article.
// The exam player is a plain file under web/exams/files/ (copied from the academy folder), so this
// page needs no Firestore: the list below is the only data it renders.
const { esc, page, send, CACHE } = require('../api/_lib/site');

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
.gr{display:grid;gap:12px}
@media(min-width:760px){.gr.two{grid-template-columns:1fr 1fr}}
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
.btn2.ol{background:transparent;border:1.6px solid var(--bd);color:var(--ink)}
.btns{display:flex;flex-wrap:wrap;gap:10px}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:14px 8px;background:var(--bg);border:1px solid var(--bd);border-radius:18px;padding:16px;margin-top:18px}
.stats div{text-align:center}
.stats b{display:block;font-size:19px;font-weight:900}
.stats span{font-size:12px;color:var(--mut)}
@media(min-width:760px){.stats{grid-template-columns:repeat(4,1fr);padding:22px}}
.xg{display:flex;flex-direction:column;gap:6px;background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:16px}
.xg b{font-size:15px;font-weight:800}
.xg span{font-size:12.5px;color:var(--mut);line-height:1.7}
.xg:hover{border-color:var(--cy)}
.xl{display:flex;justify-content:space-between;gap:10px;align-items:center;background:var(--bg);border:1px solid var(--bd);border-radius:12px;padding:11px 14px;font-size:13px;font-weight:700}
.xl i{font-style:normal;font-size:12px;font-weight:800;color:var(--p);flex:none}
.crumb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12.5px;font-weight:700;color:var(--mut)}
.crumb a{color:var(--p)}
ul.tips{margin:0;padding-inline-start:18px;color:var(--mut2);font-size:13.5px;line-height:1.9}
@media(min-width:900px){.h1{font-size:31px}.wrap{padding-top:34px}}
`;

const GRADES = [
  { slug: 'p3', name: 'تالتة ابتدائي' },
  { slug: 'p4', name: 'رابعة ابتدائي' },
  { slug: 'p5', name: 'خامسة ابتدائي' },
  { slug: 'p6', name: 'سادسة ابتدائي' },
  { slug: 'prep1', name: 'أولى إعدادي' },
  { slug: 'prep2', name: 'تانية إعدادي' },
  { slug: 'prep3', name: 'تالتة إعدادي' },
];

const SUBJECTS = {
  arabic: { name: 'عربي' },
  english: { name: 'إنجليزي' },
  science: { name: 'علوم' },
  math: { name: 'رياضيات' },
  social: { name: 'دراسات' },
};

// Every published exam. `file` is the pair under web/exams/files/ (<file>.html reads <file>.json).
const EXAMS = [
  {
    grade: 'p5',
    subject: 'science',
    term: 1,
    file: 'science-p5-term1',
    questions: 100,
    minutes: 100,
    book: 'كتاب الوزارة — العلوم، الصف الخامس الابتدائي، الترم الأول',
    chapters: [
      ['الفصل الأول: العظام والعضلات', 12],
      ['الفصل الثاني: التغيرات في الفصول', 11],
      ['الفصل الثالث: شروط الإنبات', 12],
      ['الفصل الرابع: شروط النمو', 10],
      ['الفصل الخامس: من الزهرة إلى الثمرة', 11],
      ['الفصل السادس: نمو الإنسان والتكاثر', 11],
      ['الفصل السابع: نمو الحيوانات وتكاثرها', 11],
      ['الفصل الثامن: تغيرات الطقس', 11],
      ['الفصل التاسع: دورة الماء', 11],
    ],
    article: {
      title: 'إزاي تحل اختبار العلوم لخامسة ابتدائي في 100 دقيقة',
      lead: 'الاختبار 100 سؤال اختيار من متعدد على منهج الترم الأول كله، من كتاب الوزارة، مقسوم على 9 فصول. المدة 100 دقيقة، يعني دقيقة واحدة للسؤال في المتوسط. الأسئلة بتتصحح لوحدها، وبعد التسليم بتشوف إجابة كل سؤال مع توضيح ومصدر في الكتاب.',
      steps: [
        ['افتح الاختبار', 'الزرار تحت بيفتح ورقة الاختبار في صفحة لوحدها، والمؤقت بيبدأ من أول ما تبدأ.'],
        ['بص على خريطة الأسئلة', 'الخريطة بتوريك كل الـ100 سؤال وحالتهم، عشان تعرف إيه اللي فاضل وتوزّع وقتك.'],
        ['امشي بالترتيب', 'تنقّل بـ«التالي» و«السابق»، ولو سؤال وقّفك سيب عليه علامة وارجع له في الآخر.'],
        ['سلّم قبل الوقت', '«إنهاء وتسليم الورقة» بيحسب نتيجتك على طول: صح، غلط، واللي مش مجاوب.'],
        ['راجع كشف الحلول', 'لكل سؤال الإجابة الصح وتوضيح بالعربي ومصدره في كتاب الوزارة بالفصل والصفحة.'],
      ],
      tips: [
        'دقيقة للسؤال في المتوسط: 100 سؤال على 100 دقيقة، فمتقعدش أكتر من دقيقة في سؤال واحد.',
        'الفصول التسعة كلها داخلة بالتساوي تقريباً، فمفيش فصل تقدر تسيبه.',
        'استخدم كشف الحلول كمذاكرة، مش كدرجات بس: التوضيح والمصدر بيقولك ترجع لأي صفحة في الكتاب.',
        'تقدر تعيد الاختبار من الأول في أي وقت من زرار «إعادة الامتحان».',
      ],
    },
  },
];

const findGrade = (slug) => GRADES.find((g) => g.slug === slug) || null;
const examsOf = (slug) => EXAMS.filter((e) => e.grade === slug);
const examAt = (grade, subject) => EXAMS.find((e) => e.grade === grade && e.subject === subject) || null;
const examPath = (e) => `/exams/${e.grade}/${e.subject}`;
const playUrl = (e) => `/exams/files/${e.file}.html?bank=${e.file}.json`;
const label = (e) => `${SUBJECTS[e.subject].name} — ${findGrade(e.grade).name}`;

function examCard(e) {
  return `<div class="crd">
<b style="font-size:16px;font-weight:900">${esc(label(e))}</b>
<span style="display:block;color:var(--mut);font-size:12.5px;margin:6px 0 14px">${e.questions} سؤال · ${e.minutes} دقيقة · الترم ${e.term === 1 ? 'الأول' : 'الثاني'}</span>
<div class="btns"><a class="btn2 cy" href="${playUrl(e)}" target="_blank" rel="noopener">ابدأ الاختبار</a><a class="btn2 ol" href="${examPath(e)}">المقال وطريقة الحل</a></div>
</div>`;
}

function indexBody() {
  const gradeCards = GRADES.map((g) => {
    const list = examsOf(g.slug);
    const sub = list.length
      ? list.map((e) => `${SUBJECTS[e.subject].name} (${e.questions} سؤال)`).join(' · ')
      : 'لسه مفيش اختبارات مضافة للصف ده';
    return `<a class="xg" href="/exams/${g.slug}"><b>${esc(g.name)}</b><span>${esc(sub)}</span></a>`;
  }).join('');
  return `<style>${CSS}</style><div class="wrap">
<div class="sect ctr" style="margin-top:6px">
<span class="pill2">اختبارات إلكترونية</span>
<h1 class="h1">اختبارات إلكترونية على منهج الترم الأول</h1>
<p class="lead">اختبارات على منهج كتاب الوزارة، مقسومة صفوف ومواد. كل اختبار بمؤقته وخريطة أسئلته، تصحيح تلقائي، وكشف حلول فيه توضيح ومصدر لكل سؤال.</p>
</div>
<div class="sect">
<h2 class="h2">اختار الصف</h2>
<p class="h2s">كل صف جواه مواده، وكل مادة جواها اختبارها ومقاله.</p>
<div class="gr two">${gradeCards}</div>
</div>
<div class="sect">
<h2 class="h2">الاختبارات المتاحة</h2>
<p class="h2s">${EXAMS.length} اختبار متاح دلوقتي في القسم.</p>
<div class="gr two">${EXAMS.map(examCard).join('')}</div>
</div>
<div class="cta"><b>الأسئلة من كتاب الوزارة</b><p>كل سؤال مكتوب معاه مصدره في الكتاب (الفصل والصفحة)، والتوضيح بالعربي عشان ترجع للمعلومة بسرعة.</p></div>
</div>`;
}

function gradeBody(g) {
  const list = examsOf(g.slug);
  const body = list.length
    ? `<div class="gr two">${list.map(examCard).join('')}</div>`
    : `<div class="crd" style="text-align:center;padding:34px 18px"><b style="display:block;font-size:16px;font-weight:900">لسه مفيش اختبارات مضافة للصف ده</b><p class="lead" style="margin:8px 0 0">الاختبارات المتاحة دلوقتي موجودة في <a href="/exams" style="color:var(--p);font-weight:800">قسم الاختبارات</a>.</p></div>`;
  return `<style>${CSS}</style><div class="wrap">
<div class="crumb"><a href="/">الرئيسية</a><span>›</span><a href="/exams">الاختبارات</a><span>›</span><span>${esc(g.name)}</span></div>
<div class="sect" style="margin-top:18px">
<span class="pill2">${esc(g.name)}</span>
<h1 class="h1">اختبارات ${esc(g.name)}</h1>
<p class="lead" style="margin:0">اختار المادة اللي عايز تختبرها، ولكل اختبار مقاله اللي بيشرح اللي بيغطيه وإزاي تحله.</p>
</div>
<div class="sect">${body}</div>
<div class="sect"><a class="btn2 ol" href="/exams">كل الصفوف والاختبارات</a></div>
</div>`;
}

function articleBody(e) {
  const g = findGrade(e.grade);
  const a = e.article;
  const steps = a.steps.map(([t, d], i) => `<div class="stp"><i>${i + 1}</i><b>${esc(t)}</b><span>${esc(d)}</span></div>`).join('');
  const chapters = e.chapters.map(([n, c]) => `<div class="xl"><span>${esc(n)}</span><i>${c} سؤال</i></div>`).join('');
  const tips = a.tips.map((t) => `<li>${esc(t)}</li>`).join('');
  return `<style>${CSS}</style><div class="wrap">
<div class="crumb"><a href="/">الرئيسية</a><span>›</span><a href="/exams">الاختبارات</a><span>›</span><a href="/exams/${g.slug}">${esc(g.name)}</a><span>›</span><span>${esc(SUBJECTS[e.subject].name)}</span></div>
<div class="sect" style="margin-top:18px">
<span class="pill2 g">مقال الاختبار</span>
<h1 class="h1">${esc(a.title)}</h1>
<p class="lead" style="margin:0">${esc(a.lead)}</p>
<div class="stats">
<div><b>${e.questions}</b><span>سؤال اختيار من متعدد</span></div>
<div><b>${e.minutes}</b><span>دقيقة للمدة</span></div>
<div><b>${e.chapters.length}</b><span>فصول داخلة في الاختبار</span></div>
<div><b>تلقائي</b><span>تصحيح وكشف حلول</span></div>
</div>
</div>
<div class="sect">
<h2 class="h2">إزاي تحل الاختبار</h2>
<p class="h2s">خمس خطوات من أول ما تفتح الورقة لحد ما تراجع إجاباتك.</p>
<div class="gr two">${steps}</div>
</div>
<div class="sect">
<h2 class="h2">اللي بيغطيه الاختبار</h2>
<p class="h2s">${e.chapters.length} فصول من ${esc(e.book)}، وعدد الأسئلة من كل فصل:</p>
<div class="gr two">${chapters}</div>
</div>
<div class="sect">
<h2 class="h2">نصايح قبل ما تبدأ</h2>
<div class="crd"><ul class="tips">${tips}</ul></div>
</div>
<div class="cta"><b>جاهز تبدأ؟</b><p>${e.questions} سؤال في ${e.minutes} دقيقة، والتصحيح وكشف الحلول بيظهروا أول ما تسلّم.</p>
<a class="btn2 cy" href="${playUrl(e)}" target="_blank" rel="noopener">ابدأ اختبار ${esc(SUBJECTS[e.subject].name)}</a></div>
</div>`;
}

module.exports = async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'eslamatef-sepia.vercel.app';
  const u = new URL(req.url || '/', 'https://' + host);
  const q = (k) => String((req.query && req.query[k]) || u.searchParams.get(k) || '').toLowerCase();
  const gradeSlug = q('grade');
  const subjectSlug = q('subject');

  if (!gradeSlug) {
    return send(res, 200, page({
      host, path: '/exams', current: '/exams',
      title: 'اختبارات إلكترونية على منهج الترم الأول — صفوف ومواد | Eslam Atef',
      description: 'اختبارات إلكترونية على منهج كتاب الوزارة للترم الأول، مقسومة صفوف ومواد: مؤقت، تصحيح تلقائي، وكشف حلول بتوضيح ومصدر لكل سؤال.',
      body: indexBody(),
    }), CACHE);
  }

  const g = findGrade(gradeSlug);
  if (!g) return notFound(res, host, u.pathname);
  if (!subjectSlug) {
    return send(res, 200, page({
      host, path: `/exams/${g.slug}`, current: '/exams',
      title: `اختبارات ${g.name} — الترم الأول | Eslam Atef`,
      description: `اختبارات إلكترونية على منهج الترم الأول لـ${g.name}: اختار المادة، ابدأ الاختبار بمؤقته، وشوف الحلول والتوضيح والمصدر لكل سؤال.`,
      body: gradeBody(g),
    }), CACHE);
  }

  const e = examAt(g.slug, subjectSlug);
  if (!e) return notFound(res, host, u.pathname);
  return send(res, 200, page({
    host, path: examPath(e), current: '/exams',
    title: `${e.article.title} | Eslam Atef`,
    description: e.article.lead.slice(0, 300),
    ld: {
      '@context': 'https://schema.org', '@type': 'Quiz',
      name: `${label(e)} — الترم الأول`, educationalLevel: g.name,
      numberOfQuestions: e.questions, timeRequired: `PT${e.minutes}M`,
      inLanguage: 'ar', url: `https://${host}${examPath(e)}`,
    },
    body: articleBody(e),
  }), CACHE);
};

// The home page builds its exams block from the same list, so there is one source for it.
module.exports.EXAMS = EXAMS;
module.exports.GRADES = GRADES;
module.exports.SUBJECTS = SUBJECTS;
module.exports.playUrl = playUrl;
module.exports.examPath = examPath;
module.exports.label = label;

function notFound(res, host, path) {
  return send(res, 404, page({
    host, path, current: '/exams', title: 'الاختبار غير موجود', description: '',
    body: `<div style="max-width:600px;margin:60px auto;text-align:center;padding:0 16px"><h1 style="font-size:22px">الاختبار ده مش موجود</h1><p><a class="btn2 cy" style="display:inline-flex;text-decoration:none" href="/exams">رجوع لقسم الاختبارات</a></p></div>`,
  }), 'no-store');
}
