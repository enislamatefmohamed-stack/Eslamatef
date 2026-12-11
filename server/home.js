// api/home.js  -  the home page ("/") as plain server-rendered HTML. No Flutter.
const { esc, list, live, thumb, original, page, send, ICON, waLink } = require('../api/_lib/site');
const REVIEWS = require('../api/_lib/reviews.json');
const FAQ = require('../api/_lib/faq.json');
const HOME_LD = require('../api/_lib/home-ld.json');

// The platform's official courses (same list the app shows). Hidden/removed courses stay out.
const COURSES = [
  { id: '01_cs_fundamentals', title: 'البرمجة والذكاء الاصطناعي للأطفال | من الصفر للاحتراف', category: 'الكورس التأسيسي الشامل', badge: 'متاح الآن بالكامل ', image: 'assets/images/courses/course_01.png' },
  { id: '02_algorithms', title: 'كورس الخوارزميات والتفكير المنطقي', category: 'تفكير حسابي ومنطقي', badge: 'قريباً ⏳', image: 'assets/images/courses/course_02.png' },
  { id: '04_python', title: 'كورس لغة بايثون للأطفال واليافعين', category: 'لغات العصر البرمجية', badge: 'قريباً ⏳', image: 'assets/images/courses/course_04.png' },
  { id: '05_ai_tools', title: 'الذكاء الاصطناعي والأدوات والوكلاء', category: 'تقنيات المستقبل', badge: 'قريباً ⏳', image: 'assets/images/courses/course_05.png' },
  { id: '07_cybersecurity', title: 'كورس الهاكر الأخلاقي', category: 'أمان وحماية الأنظمة', badge: 'قريباً ⏳', image: 'assets/images/courses/course_07.png' },
];
const HIDDEN = new Set(['03_scratch', '08_roblox_lua', '06_ai_agents']);
const courseColor = (id) => /algorithm/.test(id) ? '#8B5CF6' : /python/.test(id) ? '#10B981' : /agent/.test(id) ? '#EC4899' : /tools/.test(id) ? '#F59E0B' : '#00E5FF';

const A_FIELDS = ['title', 'category', 'imageUrl', 'image', 'thumbnail', 'cover', 'displayOrder', 'order', 'createdAt', 'isPublished', 'status', 'scheduledPublishDate'];
const C_FIELDS = ['title', 'image', 'imageUrl', 'isPublished', 'status', 'scheduledPublishDate', 'lessons'];

const num = (v, d) => (typeof v === 'number' ? v : d);
function cardHtml(it, eager) {
  const src = thumb(it.image), orig = original(it.image);
  return `<a class="cd" href="${esc(it.href)}"><div class="im"><img src="${esc(src)}" alt="${esc(it.title)}" width="310" height="145" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} onerror="if(this.src.indexOf('/t/')>-1){this.onerror=null;this.src='${esc(orig)}'}"><span class="bd" style="border-color:${it.color}cc">${esc(it.label)}</span><span class="ic" style="background:${it.color}">${it.icon}</span></div><div class="tx"><h3>${esc(it.title)}</h3><div class="st">${esc(it.sub)}</div><div class="go" style="color:${it.color}">${esc(it.cta)} ←</div></div></a>`;
}
const sectionHead = (tag, title, sub) => `<div class="tag">${tag}</div><h2>${esc(title)}</h2><p class="sb">${esc(sub)}</p>`;
const stars = (n) => ''.repeat(n);

module.exports = async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'eslamatef-sepia.vercel.app';
  let arts = [], courses = [];
  try {
    [arts, courses] = await Promise.all([list('articles', A_FIELDS), list('courses', C_FIELDS)]);
  } catch (e) { /* render the page with the built-in lists */ }

  const A = arts.filter(live).sort((a, b) => {
    const oa = num(a.displayOrder, num(a.order, 50)), ob = num(b.displayOrder, num(b.order, 50));
    if (oa !== ob) return oa - ob;
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });
  const aItems = A.slice(0, 12).map((a) => ({
    href: `/blog?id=${encodeURIComponent(a._id)}`, title: a.title || 'مقال تعليمي جديد',
    sub: a.category || 'مدونة علوم الحاسب والذكاء الاصطناعي', label: 'مقال تفاعلي ', color: '#10B981',
    icon: ICON.article.replace(/width="22" height="22"/, 'width="16" height="16"'), cta: 'قراءة المقال',
    image: a.imageUrl || a.image || a.thumbnail || a.cover || 'assets/images/courses/course_01.png',
  }));

  const cItems = COURSES.map((c) => ({
    href: `/courses?course=${encodeURIComponent(c.id)}`, title: c.title, sub: c.category, label: c.badge, color: courseColor(c.id),
    icon: ICON.hat, cta: 'تصفح الكورس', image: c.image,
  }));
  for (const c of courses.filter(live)) {
    if (HIDDEN.has(c._id)) continue;
    const off = COURSES.find((o) => o.id === c._id);
    const ctitle = (off && off.title) || c.title || 'الكورس';
    for (const l of (c.lessons || []).filter((x) => x && x.id && live(x)).slice(0, 2)) {
      if (!l.title) continue;
      cItems.push({
        href: `/courses?course=${encodeURIComponent(c._id)}&lesson=${encodeURIComponent(l.id)}`, title: l.title,
        sub: `ضمن ${ctitle}`, label: 'محاضرة تطبيقية ', color: '#FF7A00', icon: ICON.play, cta: 'شاهد المحاضرة',
        image: l.imageUrl || l.image || (off && off.image) || c.imageUrl || c.image || 'assets/images/courses/course_01.png',
      });
    }
  }

  const reviewCard = (r, i) => `<div class="rc"${i >= 6 ? ' data-x hidden' : ''}><div class="tp"><span class="stars">${stars(r.stars)}</span><span class="q">”</span></div><p>${esc(r.text)}</p><button class="rm" type="button" hidden>اقرأ المزيد</button><div class="who"><span class="av" style="background:${r.color}">${esc(r.initial)}</span><div><b>${esc(r.name)}</b><span>${esc(r.badge)}</span></div></div></div>`;

  const body = `<main>
<section class="hero"><picture><source type="image/webp" srcset="/t/assets/images/hero_classroom.webp"><img class="bg" src="/assets/assets/images/hero_classroom.jpg" alt="" width="1000" height="563" fetchpriority="high"></picture>
<div class="c"><span class="pill">${ICON.verified}<span>أكاديمية Eslam Atef | Code &amp; AI للأجيال القادمة</span></span>
<h1>كل اللي طفلك محتاجه في التكنولوجيا،<br><em>في اشتراك واحد.</em></h1>
<p>من أساسيات علوم الحاسب والتفكير المنطقي، إلى بايثون وهندسة وكلاء الذكاء الاصطناعي. منهج تطبيقي ومتابعة فردية حية خطوة بخطوة من الصفر حتى الاحتراف مع م. إسلام عاطف.</p>
<div class="acts"><a class="btn cy" href="${waLink('السلام عليكم م. إسلام، أريد الاشتراك في كورسات الأكاديمية ومعرفة باقات الاشتراك المتاحة.')}" target="_blank" rel="noopener">اشترك وابدأ التعلّم</a><a class="btn ol" href="/courses">استكشف الكورسات الـ 5 ←</a></div></div></section>
<section class="apppromo" aria-label="تطبيق Code &amp; AI"><style>
.apppromo{max-width:1180px;margin:26px auto 0;padding:0 14px}
.ap-card{background:var(--card,#fff);border:1px solid var(--bd,#E2E8F0);border-radius:20px;padding:22px;box-shadow:0 8px 26px rgba(15,23,42,.07);display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.ap-head{display:flex;align-items:center;gap:15px;flex:1;min-width:230px}
.ap-ic{width:66px;height:66px;border-radius:18px;flex:none;background:#fff;border:1px solid var(--bd,#E2E8F0);box-shadow:0 4px 14px rgba(2,132,199,.14);padding:5px}
.ap-tx b{display:block;font-size:19px;font-weight:900;color:var(--ink,#0F172A);line-height:1.5}
.ap-tx span{display:block;font-size:13px;color:var(--mut,#64748B);line-height:1.75;margin-top:4px}
.ap-side{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
.ap-btn{display:inline-flex;align-items:center;justify-content:center;background:#0284C7;color:#fff;font-weight:900;font-size:15px;min-height:54px;padding:0 30px;border-radius:14px;text-decoration:none;white-space:nowrap;box-shadow:0 6px 18px rgba(2,132,199,.28)}
.ap-btn:hover{background:#0369A1;color:#fff}
.ap-qr{text-align:center;flex:none}
.ap-qr img{width:106px;height:106px;border:1px solid var(--bd,#E2E8F0);border-radius:12px;background:#fff;padding:5px;display:block}
.ap-qr span{display:block;font-size:11.5px;color:var(--mut,#64748B);margin-top:6px;white-space:nowrap}
@media(max-width:700px){.ap-card{flex-direction:column;align-items:stretch;padding:18px;gap:16px}.ap-head{gap:13px}.ap-ic{width:58px;height:58px;border-radius:16px}.ap-tx b{font-size:17px}.ap-side{flex-direction:column;align-items:stretch;gap:14px}.ap-btn{width:100%;font-size:15.5px}.ap-qr{align-self:center}}
</style>
<div class="ap-card">
<div class="ap-head"><img class="ap-ic" src="/icons/Icon-192.png" alt="تطبيق Code &amp; AI" width="66" height="66" loading="lazy">
<div class="ap-tx"><b>تطبيق Code &amp; AI على موبايلك</b><span>نفس الموقع بالكامل، مجاني، وبيحدّث نفسه تلقائيًا.</span></div></div>
<div class="ap-side"><a class="ap-btn" href="/app">حمّل التطبيق</a>
<div class="ap-qr"><img src="data:image/png;base64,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" alt="كود QR لتحميل تطبيق Code &amp; AI" width="106" height="106" loading="lazy"><span>امسح الكود وحمّل</span></div></div>
</div></section>
<section class="trust"><div class="bx">
<div class="m">${ICON.school}<b>5</b><span>كورسات تخصصية متدرجة من الصفر</span></div>
<div class="m">${ICON.video}<b>+500</b><span>ساعة تدريب تفاعلية عبر Zoom</span></div>
<div class="m">${ICON.bot}<b>+30</b><span>مشروع ولعبة برمجية عملية</span></div>
<div class="m">${ICON.shield}<b>100%</b><span>متابعة وتقارير دورية مستمرة لولي الأمر</span></div></div></section>
<section class="sec" id="articles">${sectionHead(' مدونة ومقالات المستقبل', 'أحدث المقالات التقنية والمعرفية التفاعلية', 'مقالات تفاعلية مشوقة مصممة خصيصاً لتبسيط علوم الحاسب والذكاء الاصطناعي للأطفال واليافعين.')}
<div class="bar"><a class="all g" href="/blog">${ICON.book}<span>تصفح كل المقالات (${A.length || 53}+ مقال) ←</span></a><div class="arr"><button type="button" data-d="1" aria-label="التالي">›</button><button type="button" data-d="-1" aria-label="السابق">‹</button></div></div>
<div class="sl" data-sl>${aItems.map((it, i) => cardHtml(it, i === 0)).join('')}</div></section>
<section class="sec" id="reviews">${sectionHead(' تجارب حقيقية وقصص نجاح', 'آراء الطلاب وأولياء الأمور في الأكاديمية', 'شهادات حية من طلابنا في مختلف الكورسات وكيف أحدث التعلم التطبيقي فارقاً حقيقياً في شغفهم ومستواهم البرمجي.')}
<div class="rv">${REVIEWS.map(reviewCard).join('')}</div>
<div class="cnt"><span style="color:#F59E0B"></span><span>+101 طالب وولي أمر شاركوا تجربتهم الإيجابية معنا</span></div>
<button class="more" type="button" id="more"> شوف تجارب أكثر (+101 تجربة)</button></section>
<section class="sec" id="courses">${sectionHead(' الكورسات والمسارات المعتمدة', 'مسارات البرمجة والذكاء الاصطناعي للأجيال الصاعدة', 'منهج احترافي متكامل يبدأ من أساسيات علوم الحاسب حتى هندسة الذكاء الاصطناعي وصناعة الألعاب.')}
<div class="bar"><a class="all c" href="/courses">${ICON.hat}<span>استكشف كل الكورسات ←</span></a><div class="arr"><button type="button" data-d="1" aria-label="التالي">›</button><button type="button" data-d="-1" aria-label="السابق">‹</button></div></div>
<div class="sl" data-sl>${cItems.map((it) => cardHtml(it, false)).join('')}</div></section>
<section class="sec faq">${sectionHead('إجابات شفافة', 'الأسئلة الشائعة التي تدور في ذهن أولياء الأمور', 'كل ما تحتاج معرفته عن طريقة تدريسنا ومتابعتنا الدقيقة لكل طالب في الأكاديمية.')}
<div style="margin-top:36px">${FAQ.map((f) => `<details class="fq"><summary>${esc(f.q)}</summary><div>${esc(f.a)}</div></details>`).join('')}</div></section>
</main>`;

  const js = `(function(){var d=document;
d.querySelectorAll('.arr button').forEach(function(b){b.onclick=function(){var s=b.closest('section').querySelector('[data-sl]');s.scrollBy({left:-(+b.dataset.d)*300,behavior:'smooth'})}});
var more=d.getElementById('more'),open=false;more.onclick=function(){open=!open;d.querySelectorAll('[data-x]').forEach(function(e){e.hidden=!open});more.textContent=open?'عرض أقل':' شوف تجارب أكثر (+101 تجربة)'};
d.querySelectorAll('.rc').forEach(function(c){var p=c.querySelector('p'),b=c.querySelector('.rm');if(p.scrollHeight>p.clientHeight+2||c.hidden){b.hidden=false}b.onclick=function(){var o=p.classList.toggle('open');b.textContent=o?'عرض أقل':'اقرأ المزيد'}});
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){d.querySelectorAll('[data-sl]').forEach(function(s){var pos=0,pause=false,vis=false;
new IntersectionObserver(function(e){vis=e[0].isIntersecting}).observe(s);
['touchstart','mouseenter','pointerdown'].forEach(function(t){s.addEventListener(t,function(){pause=true})});['mouseleave'].forEach(function(t){s.addEventListener(t,function(){pause=false;pos=-s.scrollLeft})});
s.addEventListener('touchend',function(){setTimeout(function(){pause=false;pos=-s.scrollLeft},2500)},{passive:true});
var last=0;function tick(t){if(vis&&!pause&&t-last>38){last=t;var max=s.scrollWidth-s.clientWidth;pos+=1;if(pos>=max)pos=0;s.scrollLeft=-pos}requestAnimationFrame(tick)}requestAnimationFrame(tick)})}
})();`;

  const title = 'منصة إسلام عاطف | تعليم علوم الحاسب والبرمجة والذكاء الاصطناعي — Code & AI';
  return send(res, 200, page({
    host, path: '/', title, current: '/', extraJs: js,
    description: 'تعلم علوم الحاسب، البرمجة بلغة بايثون ودارت، وتطبيقات الذكاء الاصطناعي مع مستر إسلام عاطف. مسارات تفاعلية من الصفر للاحتراف ومشاريع تؤهلك لسوق العمل.',
    preload: '<link rel="preload" as="image" href="/t/assets/images/hero_classroom.webp" type="image/webp" fetchpriority="high">',
    ld: HOME_LD,
    body,
  }));
};
