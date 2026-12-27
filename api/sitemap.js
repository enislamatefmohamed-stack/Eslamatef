// api/sitemap.js
// Vercel Serverless Function: Dynamic & Automated XML Sitemap Generator for Google Search Console
// Automatically syncs with Cloud Firestore so any newly added course, lesson, or article is indexed immediately.

const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'eslam-atef-code-ai';
const FIREBASE_API_KEY = process.env.FIREBASE_API_KEY || 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U';

// Courses no longer offered on the platform: keep them out of the sitemap.
const HIDDEN_COURSES = new Set(['03_scratch', '08_roblox_lua', '06_ai_agents', '04_python']);

function escapeXml(unsafe) {
  return (unsafe || '')
    .toString()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

let RAW = null;
try { RAW = require('../server/data/raw.json'); } catch (e) { RAW = null; }

async function fetchFirestoreCollection(collectionName) {
  const out = [];
  let token = '';
  try {
    for (let i = 0; i < 20; i++) {
      const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/${collectionName}?pageSize=100&key=${FIREBASE_API_KEY}${token ? '&pageToken=' + encodeURIComponent(token) : ''}`;
      const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
      if (!res.ok) {
        console.warn('Firestore REST ' + collectionName + ' returned status ' + res.status);
        break;
      }
      const data = await res.json();
      out.push(...(data.documents || []));
      token = data.nextPageToken;
      if (!token) break;
    }
  } catch (err) {
    console.error('Error fetching ' + collectionName + ' from Firestore REST:', err.message);
  }
  if (out.length) return out;
  // Fall back to the build-time snapshot only when the live read returns nothing,
  // so a freshly published article shows up in the sitemap right away.
  if (RAW && Array.isArray(RAW[collectionName])) return RAW[collectionName];
  return out;
}

module.exports = async function handler(req, res) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'eslamatef-sepia.vercel.app';
  const protocol = req.headers['x-forwarded-proto'] || (host.includes('localhost') ? 'http' : 'https');
  const baseUrl = `${protocol}://${host}`;

  const nowIso = new Date().toISOString();
  // Real last-modified dates. Google ignores a lastmod that changes on every fetch, so the
  // static pages carry the date their content last changed (bump when the page itself is edited),
  // and listing pages take the newest item date from the live data below.
  const PAGES_UPDATED = '2026-12-14';
  const TOOLS_UPDATED = '2026-12-14';
  const GAMES_UPDATED = '2026-12-14';

  // 1. Core Platform Pages
  const urlEntries = [
    { loc: `${baseUrl}/`, lastmod: PAGES_UPDATED, changefreq: 'daily', priority: '1.0' },
    { loc: `${baseUrl}/read`, lastmod: PAGES_UPDATED, changefreq: 'daily', priority: '0.95' },
    { loc: `${baseUrl}/blog`, lastmod: PAGES_UPDATED, changefreq: 'daily', priority: '0.90' },
    { loc: `${baseUrl}/courses`, lastmod: PAGES_UPDATED, changefreq: 'weekly', priority: '0.90' },
    { loc: `${baseUrl}/tools`, lastmod: PAGES_UPDATED, changefreq: 'weekly', priority: '0.80' },
    { loc: `${baseUrl}/games`, lastmod: PAGES_UPDATED, changefreq: 'monthly', priority: '0.70' },
    { loc: `${baseUrl}/about`, lastmod: PAGES_UPDATED, changefreq: 'monthly', priority: '0.60' },
    { loc: `${baseUrl}/contact`, lastmod: PAGES_UPDATED, changefreq: 'monthly', priority: '0.60' },
    { loc: `${baseUrl}/privacy`, lastmod: PAGES_UPDATED, changefreq: 'yearly', priority: '0.40' },
    { loc: `${baseUrl}/curricula`, lastmod: PAGES_UPDATED, changefreq: 'weekly', priority: '0.80' },
    { loc: `${baseUrl}/lessons`, lastmod: PAGES_UPDATED, changefreq: 'weekly', priority: '0.75' },
    { loc: `${baseUrl}/quiz`, lastmod: PAGES_UPDATED, changefreq: 'monthly', priority: '0.60' },
    { loc: `${baseUrl}/challenge`, lastmod: PAGES_UPDATED, changefreq: 'monthly', priority: '0.60' },
    { loc: `${baseUrl}/profile`, lastmod: PAGES_UPDATED, changefreq: 'monthly', priority: '0.50' },
    { loc: `${baseUrl}/games/code-ai-games.html`, lastmod: GAMES_UPDATED, changefreq: 'weekly', priority: '0.80' },
    { loc: `${baseUrl}/games/bug-hunter.html`, lastmod: GAMES_UPDATED, changefreq: 'monthly', priority: '0.70' },
    ...['codeai-audfix','codeai-b64','codeai-compress','codeai-converter','codeai-cycle','codeai-htmled','codeai-img2pdf','codeai-pdf','codeai-pdfcomp','codeai-pdfimg','codeai-pdftext','codeai-pomo','codeai-pyexp','codeai-qr','codeai-recorder','codeai-repeat','codeai-sitemap','codeai-tclean']
      .map((t) => ({ loc: `${baseUrl}/tools/${t}.html`, lastmod: TOOLS_UPDATED, changefreq: 'monthly', priority: '0.70' })),
  ];

  // 1.5 Exam catalogue: the exams hub, one page per grade, and one page per subject exam.
  // Google already knows these pages through internal links; listing them makes the sitemap complete.
  try {
    const ex = require('../server/data/exams.json');
    const EXAMS_UPDATED = '2026-12-25';
    const gradeSlugs = (ex.grades || []).map((g) => g && g.slug).filter(Boolean);
    const pairs = [];
    const seenPair = new Set();
    for (const e of (ex.exams || [])) {
      if (!e || !e.grade || !e.subject) continue;
      const k = e.grade + '/' + e.subject;
      if (seenPair.has(k)) continue;
      seenPair.add(k);
      pairs.push(e);
    }
    urlEntries.push({ loc: `${baseUrl}/exams`, lastmod: EXAMS_UPDATED, changefreq: 'weekly', priority: '0.85' });
    for (const g of gradeSlugs) {
      urlEntries.push({ loc: `${baseUrl}/exams/${encodeURIComponent(g)}`, lastmod: EXAMS_UPDATED, changefreq: 'weekly', priority: '0.80' });
    }
    // The five sections of every grade are real pages with their own content and links.
    for (const g of gradeSlugs) {
      for (const sec of ['lessons', 'reviews', 'books', 'exams', 'ratings']) {
        urlEntries.push({ loc: `${baseUrl}/exams/${encodeURIComponent(g)}/${sec}`, lastmod: EXAMS_UPDATED, changefreq: 'weekly', priority: '0.70' });
      }
    }
    for (const e of pairs) {
      urlEntries.push({ loc: `${baseUrl}/exams/${encodeURIComponent(e.grade)}/exams/${encodeURIComponent(e.subject)}`, lastmod: EXAMS_UPDATED, changefreq: 'monthly', priority: '0.75' });
    }
  } catch (err) {
    console.error('Error adding exam pages to sitemap:', err.message);
  }

  // 2. Fetch Live Courses & Lessons directly from Firestore (Live & Automated)
  try {
    const coursesDocs = await fetchFirestoreCollection('courses');

    for (const doc of coursesDocs) {
      const courseId = doc.name ? doc.name.split('/').pop() : null;
      if (!courseId) continue;
      if (HIDDEN_COURSES.has(courseId)) continue;

      const fields = doc.fields || {};
      const isPublished = fields.isPublished ? fields.isPublished.booleanValue !== false : true;
      if (!isPublished) continue;

      const courseStatus = fields.status && fields.status.stringValue ? fields.status.stringValue : 'منشور';
      if (courseStatus === 'مسودة') continue;

      const courseScheduled = fields.scheduledPublishDate && fields.scheduledPublishDate.stringValue ? fields.scheduledPublishDate.stringValue : null;
      if (courseScheduled && new Date(courseScheduled) > new Date()) continue;

      const updatedTime = doc.updateTime || nowIso;

      // A course is public only once it has at least one published lesson: an empty course
      // page is a thin page, so it stays out of the sitemap until its first lesson publishes.
      const lessonsList = fields.lessons && fields.lessons.arrayValue && fields.lessons.arrayValue.values
        ? fields.lessons.arrayValue.values
        : [];

      for (const lessonVal of lessonsList) {
        const lFields = lessonVal.mapValue ? lessonVal.mapValue.fields : null;
        if (!lFields) continue;

        const lessonId = lFields.id && lFields.id.stringValue ? lFields.id.stringValue : null;
        if (!lessonId) continue;

        const isLessonPublished = lFields.isPublished ? lFields.isPublished.booleanValue !== false : true;
        if (!isLessonPublished) continue;

        const lStatus = lFields.status && lFields.status.stringValue ? lFields.status.stringValue : 'منشور';
        if (lStatus === 'مسودة') continue;

        const lScheduled = lFields.scheduledPublishDate && lFields.scheduledPublishDate.stringValue ? lFields.scheduledPublishDate.stringValue : null;
        if (lScheduled && new Date(lScheduled) > new Date()) continue;

        urlEntries.push({
          loc: `${baseUrl}/courses/${encodeURIComponent(courseId)}/${encodeURIComponent(lessonId)}`,
          lastmod: updatedTime,
          changefreq: 'weekly',
          priority: '0.85',
        });
      }

      // Course URL, only when the course has at least one published lesson
      if (urlEntries.some((u) => u.loc.startsWith(`${baseUrl}/courses/${encodeURIComponent(courseId)}/`))) {
        urlEntries.push({
          loc: `${baseUrl}/courses/${encodeURIComponent(courseId)}`,
          lastmod: updatedTime,
          changefreq: 'weekly',
          priority: '0.90',
        });
      }
    }
  } catch (e) {
    console.error('Error generating dynamic courses in sitemap:', e.message);
  }

  // 3. Fetch Live Articles (المقالات) directly from Firestore
  try {
    const articlesDocs = await fetchFirestoreCollection('articles');

    for (const doc of articlesDocs) {
      const articleId = doc.name ? doc.name.split('/').pop() : null;
      if (!articleId) continue;

      const fields = doc.fields || {};
      const isPublished = fields.isPublished ? fields.isPublished.booleanValue !== false : true;
      if (!isPublished) continue;

      const articleStatus = fields.status && fields.status.stringValue ? fields.status.stringValue : 'منشور';
      if (articleStatus === 'مسودة') continue;

      const artScheduled = fields.scheduledPublishDate && fields.scheduledPublishDate.stringValue ? fields.scheduledPublishDate.stringValue : null;
      if (artScheduled && new Date(artScheduled) > new Date()) continue;

      const updatedTime = doc.updateTime || nowIso;

      urlEntries.push({
        loc: `${baseUrl}/blog/${encodeURIComponent(articleId)}`,
        lastmod: updatedTime,
        changefreq: 'weekly',
        priority: '0.85',
      });
    }
  } catch (e) {
    console.error('Error generating dynamic articles in sitemap:', e.message);
  }

  // 3.5 Fetch Live Standalone Lessons (الدروس والمناهج) directly from Firestore
  try {
    const lessonsDocs = await fetchFirestoreCollection('lessons');

    for (const doc of lessonsDocs) {
      const lessonId = doc.name ? doc.name.split('/').pop() : null;
      if (!lessonId) continue;

      const fields = doc.fields || {};
      const isPublished = fields.isPublished ? fields.isPublished.booleanValue !== false : true;
      if (!isPublished) continue;

      const lessonStatus = fields.status && fields.status.stringValue ? fields.status.stringValue : 'منشور';
      if (lessonStatus === 'مسودة') continue;

      const lessonScheduled = fields.scheduledPublishDate && fields.scheduledPublishDate.stringValue ? fields.scheduledPublishDate.stringValue : null;
      if (lessonScheduled && new Date(lessonScheduled) > new Date()) continue;

      const updatedTime = doc.updateTime || nowIso;

      urlEntries.push({
        loc: `${baseUrl}/curricula?id=${encodeURIComponent(lessonId)}`,
        lastmod: updatedTime,
        changefreq: 'weekly',
        priority: '0.85',
      });
    }
  } catch (e) {
    console.error('Error generating dynamic lessons in sitemap:', e.message);
  }

  // 4. Build XML Sitemap
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=3600');
  res.status(200).send(xml);
};
