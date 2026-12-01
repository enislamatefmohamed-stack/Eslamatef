// api/seo.js
// Vercel Serverless Function: Dynamic Per-Page <head>, Crawlable #seo-content, JSON-LD, Clean URLs & True 404s

const fs = require('fs');
const path = require('path');

const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'eslam-atef-code-ai';
const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U';
const DEFAULT_HOST = 'eslamatef-sepia.vercel.app';
const BRAND_NAME = 'كود AI';

const OFFICIAL_COURSES = [
  {
    id: '01_cs_fundamentals',
    title: 'البرمجة والذكاء الاصطناعي للأطفال | من الصفر للاحتراف',
    description: 'المدخل الشامل لفهم ما بداخل الكمبيوتر، الإنترنت والشبكات، الأمان الرقمي، والخوارزميات والبرمجة مع م. إسلام عاطف.',
    image: '/assets/assets/images/courses/course_01.png',
  },
  {
    id: '02_algorithms',
    title: 'كورس الخوارزميات والتفكير المنطقي',
    description: 'تطوير العقلية المنطقية والتفكير الحسابي، تفكيك المسائل المعقدة، وخوارزميات البحث والترتيب للأطفال.',
    image: '/assets/assets/images/courses/course_02.png',
  },
  {
    id: '03_scratch',
    title: 'كورس سكراتش وصناعة الألعاب',
    description: 'مدخل البرمجة المرئية بالبلوكات، صناعة الرسوم المتحركة، القصص التفاعلية، وبرمجة ألعاب 2D ممتعة.',
    image: '/assets/assets/images/courses/course_03.png',
  },
  {
    id: '04_python',
    title: 'كورس لغة بايثون للأطفال واليافعين',
    description: 'الانتقال لكتابة الكود النصي الحقيقي بلغة بايثون وبناء برامج وألعاب تفاعلية خطوة بخطوة.',
    image: '/assets/assets/images/courses/course_04.png',
  },
  {
    id: '05_ai_tools',
    title: 'كورس أدوات وهندسة أوامر الذكاء الاصطناعي',
    description: 'احتراف استخدام نماذج الذكاء الاصطناعي التوليدي وكتابة الأوامر الفائقة في الدراسة والابتكار.',
    image: '/assets/assets/images/courses/course_05.png',
  },
  {
    id: '06_ai_agents',
    title: 'كورس وكلاء الذكاء الاصطناعي المستقلة',
    description: 'فهم وبناء الأنظمة الذكية المستقلة التي تخطط وتنفذ المشاريع المعقدة وتوجيه الوكلاء الأذكياء.',
    image: '/assets/assets/images/courses/course_06.png',
  },
  {
    id: '07_cybersecurity',
    title: 'كورس الأمان السيبراني والدفاع الرقمي',
    description: 'أسرار حماية البيانات، التشفير، وكشف محاولات الاختراق والتصيد الاحتيالي وبناء درع أمني رقمي.',
    image: '/assets/assets/images/courses/course_07.png',
  },
  {
    id: '08_roblox_lua',
    title: 'كورس برمجة ألعاب روبلوكس بلغة Lua',
    description: 'تعلم لغة البرمجة الحقيقية Lua داخل محرك Roblox Studio وبناء عوالم ثلاثية الأبعاد تفاعلية.',
    image: '/assets/assets/images/courses/course_08.png',
  },
];

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripTags(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateText(text, maxLen = 155) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return clean.slice(0, maxLen - 3).trim() + '...';
}

function buildTitle(pageTitle, maxLen = 64) {
  const clean = String(pageTitle || '').trim();
  if (!clean) return `${BRAND_NAME} | تعليم البرمجة والذكاء الاصطناعي للأطفال والمبتدئين`;
  const suffix = ` | ${BRAND_NAME}`;
  if (clean.length + suffix.length <= maxLen) return clean + suffix;
  const trimmed = clean.slice(0, Math.max(20, maxLen - suffix.length - 1)).trim();
  return `${trimmed}…${suffix}`;
}

function fromFirestoreValue(val) {
  if (!val || typeof val !== 'object') return null;
  if ('stringValue' in val) return val.stringValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) return (val.arrayValue.values || []).map(fromFirestoreValue);
  if ('mapValue' in val) {
    const out = {};
    const fields = val.mapValue.fields || {};
    for (const k of Object.keys(fields)) out[k] = fromFirestoreValue(fields[k]);
    return out;
  }
  return null;
}

function parseFirestoreDoc(doc) {
  if (!doc || !doc.name) return null;
  const obj = { id: doc.name.split('/').pop(), _updateTime: doc.updateTime || null };
  const fields = doc.fields || {};
  for (const k of Object.keys(fields)) obj[k] = fromFirestoreValue(fields[k]);
  return obj;
}

async function fetchJsonWithTimeout(url, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCollection(colName) {
  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/${colName}?pageSize=100&key=${FIREBASE_API_KEY}`;
  const data = await fetchJsonWithTimeout(url);
  if (!data || !Array.isArray(data.documents)) return [];
  return data.documents.map(parseFirestoreDoc).filter(Boolean);
}

async function fetchDoc(colName, docId) {
  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/${colName}/${encodeURIComponent(docId)}?key=${FIREBASE_API_KEY}`;
  const data = await fetchJsonWithTimeout(url);
  return parseFirestoreDoc(data);
}

function isPublishedDoc(doc) {
  if (!doc) return false;
  if (doc.isPublished === false) return false;
  if (doc.status === 'مسودة') return false;
  const sched = doc.scheduledPublishDate || doc.scheduledDate;
  if (sched && new Date(sched) > new Date()) return false;
  return true;
}

function extractArticleBodyHtml(rawHtml, title, fallbackText) {
  let content = String(rawHtml || fallbackText || '');
  // Strip outer document wrapper if full HTML article
  const bodyMatch = content.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (bodyMatch) content = bodyMatch[1];
  content = content
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?(?:html|head|meta|link|title)[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
    .replace(/src=["']صوره(?:\s|%20)المقال\/([^"']+)["']/gi, 'src="/images/articles/15/$1"');

  // Ensure every <img> has an alt attribute
  content = content.replace(/<img\b(?![^>]*\balt=)([^>]*)>/gi, `<img alt="${escapeHtml(title)}"$1>`);
  return content;
}

function resolveAbsoluteImage(img, baseUrl) {
  const s = String(img || '').trim();
  if (!s || s === 'صوره' || s.includes('placeholder')) {
    return `${baseUrl}/assets/assets/images/logo.jpeg`;
  }
  if (s.startsWith('http://') || s.startsWith('https://')) return s;
  if (s.startsWith('/')) return `${baseUrl}${s}`;
  if (s.startsWith('assets/')) return `${baseUrl}/assets/${s}`;
  return `${baseUrl}/assets/assets/images/logo.jpeg`;
}

async function loadShellHtml(baseUrl) {
  const candidates = [
    path.join(__dirname, 'shell.html'),
    path.join(process.cwd(), 'build', 'web', 'index.html'),
    path.join(process.cwd(), 'web', 'index.html'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8');
    } catch (_) {}
  }
  try {
    const res = await fetch(`${baseUrl}/app-shell.html`, { headers: { Accept: 'text/html' } });
    if (res.ok) return await res.text();
  } catch (_) {}
  return null;
}

function buildBreadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

function injectHeadAndContent(shellHtml, opts) {
  const {
    title,
    description,
    canonicalUrl,
    ogImage,
    ogType = 'website',
    robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    jsonLd = null,
    seoBodyHtml = '',
  } = opts;

  let html = shellHtml;

  // Strip keywords meta everywhere
  html = html.replace(/<meta[^>]+name=["']keywords["'][^>]*>\s*/gi, '');

  // Ensure html lang="ar" dir="rtl" and valid base href
  html = html.replace(/<html\b[^>]*>/i, '<html lang="ar" dir="rtl">');
  html = html.replace(/\$FLUTTER_BASE_HREF/g, '/');

  // Replace head metadata cleanly
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(/<meta\s+name=["']title["'][^>]*>/i, `<meta name="title" content="${escapeHtml(title)}">`);
  html = html.replace(/<meta\s+name=["']description["'][^>]*>/i, `<meta name="description" content="${escapeHtml(description)}">`);
  html = html.replace(/<meta\s+name=["']robots["'][^>]*>/i, `<meta name="robots" content="${escapeHtml(robots)}">`);
  html = html.replace(/<link\s+rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${escapeHtml(canonicalUrl)}">`);

  html = html.replace(/<meta\s+property=["']og:type["'][^>]*>/i, `<meta property="og:type" content="${escapeHtml(ogType)}">`);
  html = html.replace(/<meta\s+property=["']og:site_name["'][^>]*>/i, `<meta property="og:site_name" content="${escapeHtml(BRAND_NAME)}">`);
  html = html.replace(/<meta\s+property=["']og:url["'][^>]*>/i, `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">`);
  html = html.replace(/<meta\s+property=["']og:title["'][^>]*>/i, `<meta property="og:title" content="${escapeHtml(title)}">`);
  html = html.replace(/<meta\s+property=["']og:description["'][^>]*>/i, `<meta property="og:description" content="${escapeHtml(description)}">`);
  html = html.replace(/<meta\s+property=["']og:image["'][^>]*>/i, `<meta property="og:image" content="${escapeHtml(ogImage)}">`);

  html = html.replace(/<meta\s+name=["']twitter:url["'][^>]*>/i, `<meta name="twitter:url" content="${escapeHtml(canonicalUrl)}">`);
  html = html.replace(/<meta\s+name=["']twitter:title["'][^>]*>/i, `<meta name="twitter:title" content="${escapeHtml(title)}">`);
  html = html.replace(/<meta\s+name=["']twitter:description["'][^>]*>/i, `<meta name="twitter:description" content="${escapeHtml(description)}">`);
  html = html.replace(/<meta\s+name=["']twitter:image["'][^>]*>/i, `<meta name="twitter:image" content="${escapeHtml(ogImage)}">`);

  if (jsonLd) {
    const ldScript = `<script type="application/ld+json">\n${JSON.stringify(jsonLd, null, 2)}\n</script>`;
    if (/<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/i.test(html)) {
      html = html.replace(/<script\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/i, ldScript);
    } else {
      html = html.replace(/<\/head>/i, `${ldScript}\n</head>`);
    }
  }

  // Inject semantic SEO content container before Flutter bootstrap (removed on flutter-first-frame)
  if (seoBodyHtml) {
    const block = `<div id="seo-content" dir="rtl" style="position:relative;z-index:1;max-width:960px;margin:0 auto;padding:24px 16px;color:#e2e8f0;font-family:Cairo,sans-serif;direction:rtl;text-align:right;line-height:1.8;">${seoBodyHtml}</div>`;
    if (html.includes('<script src="flutter_bootstrap.js"')) {
      html = html.replace('<script src="flutter_bootstrap.js"', `${block}\n  <script src="flutter_bootstrap.js"`);
    } else {
      html = html.replace(/<\/body>/i, `${block}\n</body>`);
    }
  }

  return html;
}

module.exports = async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || DEFAULT_HOST;
  const protocol = req.headers['x-forwarded-proto'] || (host.includes('localhost') ? 'http' : 'https');
  const baseUrl = `${protocol}://${host}`;

  const parsedUrl = new URL(req.url || '/', baseUrl);
  let pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';
  const query = parsedUrl.searchParams;

  // Clean URL 301 Redirects from legacy query URLs
  if ((pathname === '/blog' || pathname === '/articles') && (query.get('id') || query.get('article') || query.get('articleId'))) {
    const aid = query.get('id') || query.get('article') || query.get('articleId');
    res.setHeader('Location', `${baseUrl}/blog/${encodeURIComponent(aid)}`);
    return res.status(301).end();
  }
  if (pathname === '/courses' && (query.get('course') || query.get('courseId') || query.get('id'))) {
    const cid = query.get('course') || query.get('courseId') || query.get('id');
    const lid = query.get('lesson') || query.get('lessonId');
    const target = lid
      ? `${baseUrl}/courses/${encodeURIComponent(cid)}?lesson=${encodeURIComponent(lid)}`
      : `${baseUrl}/courses/${encodeURIComponent(cid)}`;
    res.setHeader('Location', target);
    return res.status(301).end();
  }

  const shellHtml = await loadShellHtml(baseUrl);
  if (!shellHtml) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(503).send('<h1>Loading...</h1>');
  }

  let status = 200;
  let title = `${BRAND_NAME} | تعليم البرمجة والذكاء الاصطناعي للأطفال والمبتدئين`;
  let description = 'تعلم علوم الحاسب، البرمجة بلغة بايثون وسكراتش، وتطبيقات الذكاء الاصطناعي مع م. إسلام عاطف في أكاديمية كود AI.';
  let canonicalUrl = `${baseUrl}${pathname === '/' ? '/' : pathname}`;
  let ogImage = `${baseUrl}/assets/assets/images/logo.jpeg`;
  let ogType = 'website';
  let robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  let jsonLd = null;
  let seoBodyHtml = '';
  let cacheControl = 'public, s-maxage=300, stale-while-revalidate=600';

  try {
    // 1. HOME PAGE
    if (pathname === '/') {
      const tracksLinks = OFFICIAL_COURSES.map(
        (c) => `<li><a href="/courses/${escapeHtml(c.id)}">${escapeHtml(c.title)}</a> — ${escapeHtml(c.description)}</li>`
      ).join('\n');
      seoBodyHtml = `
        <main>
          <h1>كود AI | تعليم البرمجة وعلوم الحاسب والذكاء الاصطناعي للأطفال والمبتدئين</h1>
          <p>أكاديمية كود AI بإشراف المهندس إسلام عاطف لتأسيس الأطفال والناشئين من الصفر في البرمجة، الخوارزميات، بايثون، سكراتش، والأمن السيبراني.</p>
          <section>
            <h2>المسارات التعليمية الـ 8</h2>
            <ul>${tracksLinks}</ul>
          </section>
          <nav>
            <a href="/courses">تصفح الكورسات</a> |
            <a href="/blog">المقالات التقنية</a> |
            <a href="/games">ألعاب الذكاء 3D</a> |
            <a href="/tools">الأدوات المجانية</a> |
            <a href="/about">عن الأكاديمية</a> |
            <a href="/contact">تواصل معنا</a>
          </nav>
        </main>`;
    }
    // 2. SINGLE ARTICLE: /blog/:id or /articles/:id
    else if (/^\/(?:blog|articles)\/([^/]+)$/.test(pathname)) {
      const match = pathname.match(/^\/(?:blog|articles)\/([^/]+)$/);
      const articleId = decodeURIComponent(match[1]);
      const article = await fetchDoc('articles', articleId);

      if (!article || !isPublishedDoc(article)) {
        status = 404;
        robots = 'noindex, nofollow';
        cacheControl = 'no-store';
        title = buildTitle('المقال غير موجود');
        description = 'المقال المطلوب غير موجود أو لم يُنشر بعد.';
        seoBodyHtml = `<main><h1>المقال غير موجود (404)</h1><p>عذراً، لم يتم العثور على المقال المطلوب.</p><a href="/blog">العودة إلى المقالات</a></main>`;
      } else {
        const artTitle = article.title || 'مقال تقني';
        const rawBody = article.htmlCode || article.content || '';
        const plainBody = stripTags(rawBody);
        title = buildTitle(artTitle);
        description = truncateText(article.summary || article.description || plainBody || artTitle, 155);
        canonicalUrl = `${baseUrl}/blog/${encodeURIComponent(articleId)}`;
        ogImage = resolveAbsoluteImage(article.imageUrl || article.image || article.coverImage, baseUrl);
        ogType = 'article';
        const bodyHtml = extractArticleBodyHtml(rawBody, artTitle, plainBody);
        const pubDate = article.createdAt || article._updateTime || new Date().toISOString();
        const modDate = article.updatedAt || article._updateTime || pubDate;

        jsonLd = {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              headline: artTitle,
              description,
              image: ogImage,
              datePublished: pubDate,
              dateModified: modDate,
              inLanguage: 'ar',
              author: { '@type': 'Person', name: 'إسلام عاطف', alternateName: 'Eslam Atef' },
              publisher: {
                '@type': 'Organization',
                name: BRAND_NAME,
                logo: { '@type': 'ImageObject', url: `${baseUrl}/assets/assets/images/logo.jpeg` },
              },
              mainEntityOfPage: canonicalUrl,
            },
            buildBreadcrumbSchema([
              { name: 'الرئيسية', url: `${baseUrl}/` },
              { name: 'المقالات', url: `${baseUrl}/blog` },
              { name: artTitle, url: canonicalUrl },
            ]),
          ],
        };

        seoBodyHtml = `
          <article>
            <h1>${escapeHtml(artTitle)}</h1>
            <p>التصنيف: ${escapeHtml(article.category || 'علوم الحاسب والذكاء الاصطناعي')} • بقلم م. إسلام عاطف</p>
            <div>${bodyHtml}</div>
            <nav>
              <a href="/blog">كل المقالات</a> | <a href="/courses">الكورسات التعليمية</a>
            </nav>
          </article>`;
      }
    }
    // 3. BLOG INDEX: /blog or /articles
    else if (pathname === '/blog' || pathname === '/articles') {
      const articles = (await fetchCollection('articles')).filter(isPublishedDoc);
      title = buildTitle('المقالات والمدونة التقنية');
      description = 'مقالات تعليمية شاملة للأطفال والناشئين في البرمجة، الذكاء الاصطناعي، الأمان السيبراني وتطوير الألعاب في أكاديمية كود AI.';
      canonicalUrl = `${baseUrl}/blog`;
      jsonLd = buildBreadcrumbSchema([
        { name: 'الرئيسية', url: `${baseUrl}/` },
        { name: 'المقالات', url: canonicalUrl },
      ]);
      const links = articles
        .map((a) => `<li><a href="/blog/${encodeURIComponent(a.id)}">${escapeHtml(a.title || a.id)}</a></li>`)
        .join('\n');
      seoBodyHtml = `<main><h1>مقالات كود AI في البرمجة والذكاء الاصطناعي</h1><p>${escapeHtml(description)}</p><ul>${links}</ul></main>`;
    }
    // 4. SINGLE COURSE: /courses/:id
    else if (/^\/courses\/([^/]+)$/.test(pathname)) {
      const match = pathname.match(/^\/courses\/([^/]+)$/);
      const courseId = decodeURIComponent(match[1]);
      let course = await fetchDoc('courses', courseId);
      const fallbackCourse = OFFICIAL_COURSES.find((c) => c.id === courseId);
      if (!course && fallbackCourse) course = fallbackCourse;

      if (!course || (course.isPublished === false || course.status === 'مسودة')) {
        status = 404;
        robots = 'noindex, nofollow';
        cacheControl = 'no-store';
        title = buildTitle('الكورس غير موجود');
        description = 'عذراً، المسار أو الكورس المطلوب غير موجود.';
        seoBodyHtml = `<main><h1>الكورس غير موجود (404)</h1><a href="/courses">تصفح جميع الكورسات</a></main>`;
      } else {
        const cTitle = course.title || fallbackCourse?.title || 'كورس برمجة';
        const cDesc = stripTags(course.description || course.desc || fallbackCourse?.description || '');
        title = buildTitle(cTitle);
        description = truncateText(cDesc || cTitle, 155);
        canonicalUrl = `${baseUrl}/courses/${encodeURIComponent(courseId)}`;
        ogImage = resolveAbsoluteImage(course.imageUrl || course.image || fallbackCourse?.image, baseUrl);
        const lessons = Array.isArray(course.lessons) ? course.lessons.filter(isPublishedDoc) : [];
        const lessonsLinks = lessons
          .map((l) => `<li><a href="/courses/${encodeURIComponent(courseId)}?lesson=${encodeURIComponent(l.id || '')}">${escapeHtml(l.title || 'محاضرة')}</a></li>`)
          .join('\n');

        jsonLd = {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Course',
              name: cTitle,
              description,
              inLanguage: 'ar',
              provider: { '@type': 'Organization', name: BRAND_NAME, url: baseUrl },
            },
            buildBreadcrumbSchema([
              { name: 'الرئيسية', url: `${baseUrl}/` },
              { name: 'الكورسات', url: `${baseUrl}/courses` },
              { name: cTitle, url: canonicalUrl },
            ]),
          ],
        };

        seoBodyHtml = `<main><h1>${escapeHtml(cTitle)}</h1><p>${escapeHtml(cDesc)}</p>${lessons.length ? `<h2>المحاضرات</h2><ul>${lessonsLinks}</ul>` : ''}<a href="/courses">جميع الكورسات</a></main>`;
      }
    }
    // 5. COURSES INDEX: /courses
    else if (pathname === '/courses') {
      const cloudCourses = (await fetchCollection('courses')).filter(isPublishedDoc);
      const merged = [...OFFICIAL_COURSES];
      for (const c of cloudCourses) {
        if (!merged.some((m) => m.id === c.id)) merged.push(c);
      }
      title = buildTitle('الكورسات والمسارات التعليمية');
      description = 'تصفح 8 مسارات متكاملة لتعليم البرمجة، بايثون، سكراتش، روبلوكس، والأمن السيبراني للأطفال في أكاديمية كود AI.';
      jsonLd = buildBreadcrumbSchema([
        { name: 'الرئيسية', url: `${baseUrl}/` },
        { name: 'الكورسات', url: canonicalUrl },
      ]);
      const links = merged
        .map((c) => `<li><a href="/courses/${encodeURIComponent(c.id)}">${escapeHtml(c.title || c.id)}</a> — ${escapeHtml(c.description || c.desc || '')}</li>`)
        .join('\n');
      seoBodyHtml = `<main><h1>مسارات وكورسات البرمجة والذكاء الاصطناعي</h1><p>${escapeHtml(description)}</p><ul>${links}</ul></main>`;
    }
    // 6. GAMES & TOOLS
    else if (pathname === '/games') {
      title = buildTitle('مكتبة الألعاب التفاعلية 3D');
      description = 'العب مجاناً 59 لعبة ذكاء ومنطق ورياضيات ثلاثية الأبعاد لتنمية التفكير البرمجي للأطفال في أكاديمية كود AI.';
      jsonLd = buildBreadcrumbSchema([
        { name: 'الرئيسية', url: `${baseUrl}/` },
        { name: 'الألعاب', url: canonicalUrl },
      ]);
      seoBodyHtml = `<main><h1>مكتبة الألعاب التفاعلية ثلاثية الأبعاد</h1><p>${escapeHtml(description)}</p><a href="/games/index.html">فتح منصة الألعاب مباشرة</a></main>`;
    } else if (pathname === '/tools') {
      title = buildTitle('الأدوات البرمجية والمكتبية المجانية');
      description = '17 أداة مجانية تعمل داخل متصفحك بخصوصية تامة: أدوات PDF، ضغط الصور، معالجة الصوت، محرر HTML، وشرح كود بايثون.';
      jsonLd = buildBreadcrumbSchema([
        { name: 'الرئيسية', url: `${baseUrl}/` },
        { name: 'الأدوات', url: canonicalUrl },
      ]);
      seoBodyHtml = `<main><h1>الأدوات الذكية والبرمجية المجانية</h1><p>${escapeHtml(description)}</p><a href="/courses">استكشف الكورسات</a></main>`;
    }
    // 7. STATIC INFO PAGES
    else if (pathname === '/about') {
      title = buildTitle('من نحن | م. إسلام عاطف');
      description = 'تعرف على رؤية ورسالة أكاديمية كود AI مع م. إسلام عاطف لتأهيل جيل عربي مبدع في البرمجة والذكاء الاصطناعي.';
      jsonLd = buildBreadcrumbSchema([
        { name: 'الرئيسية', url: `${baseUrl}/` },
        { name: 'من نحن', url: canonicalUrl },
      ]);
      seoBodyHtml = `<main><h1>عن أكاديمية كود AI وم. إسلام عاطف</h1><p>${escapeHtml(description)}</p></main>`;
    } else if (pathname === '/contact') {
      title = buildTitle('تواصل معنا');
      description = 'تواصل مع فريق أكاديمية كود AI عبر واتساب أو تليجرام أو البريد الإلكتروني للاستفسارات وحجز الدورات.';
      jsonLd = buildBreadcrumbSchema([
        { name: 'الرئيسية', url: `${baseUrl}/` },
        { name: 'تواصل معنا', url: canonicalUrl },
      ]);
      seoBodyHtml = `<main><h1>تواصل مع أكاديمية كود AI</h1><p>${escapeHtml(description)}</p></main>`;
    } else if (pathname === '/privacy') {
      title = buildTitle('سياسة الخصوصية والاستخدام');
      description = 'سياسة الخصوصية وشروط الاستخدام وحماية بيانات الأطفال والطلاب في أكاديمية كود AI.';
      jsonLd = buildBreadcrumbSchema([
        { name: 'الرئيسية', url: `${baseUrl}/` },
        { name: 'سياسة الخصوصية', url: canonicalUrl },
      ]);
      seoBodyHtml = `<main><h1>سياسة الخصوصية وشروط الاستخدام</h1><p>${escapeHtml(description)}</p></main>`;
    }
    // 8. NOINDEX / EMPTY / PRIVATE PAGES
    else if (['/curricula', '/lessons', '/challenge', '/quiz', '/admin', '/profile', '/checkout', '/recording'].includes(pathname)) {
      robots = 'noindex, nofollow';
      cacheControl = 'no-store';
      const labels = {
        '/curricula': 'المناهج والدروس',
        '/lessons': 'الدروس التعليمية',
        '/challenge': 'تحدي الأسبوع',
        '/quiz': 'الاختبارات التفاعلية',
        '/admin': 'لوحة التحكم',
        '/profile': 'الملف الشخصي',
        '/checkout': 'إتمام الاشتراك',
        '/recording': 'استوديو الشرح',
      };
      title = buildTitle(labels[pathname] || BRAND_NAME);
      description = `${labels[pathname]} في أكاديمية كود AI.`;
    }
    // 9. UNKNOWN ROUTE -> REAL 404
    else {
      status = 404;
      robots = 'noindex, nofollow';
      cacheControl = 'no-store';
      title = buildTitle('الصفحة غير موجودة (404)');
      description = 'عذراً، الرابط الذي طلبته غير موجود في موقع كود AI.';
      seoBodyHtml = `<main><h1>الصفحة غير موجودة (404)</h1><p>${escapeHtml(description)}</p><a href="/">العودة للرئيسية</a></main>`;
    }
  } catch (err) {
    console.error('SEO middleware graceful fallback:', err);
  }

  const outHtml = injectHeadAndContent(shellHtml, {
    title,
    description,
    canonicalUrl,
    ogImage,
    ogType,
    robots,
    jsonLd,
    seoBodyHtml,
  });

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  return res.status(status).send(outHtml);
};
