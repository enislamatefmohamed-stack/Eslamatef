#!/usr/bin/env node
/**
 * check-live.js — يتأكد إن الموقع الحي بيرجع محتوى حقيقي في كل صفحة وكل ملف.
 *
 * المشكلة اللي السكربت ده بيمنعها: صفحة أو ملف اختبار بيرجع 200 وبودي صفحة خطأ
 * (Not Found بحجم 1652 بايت) بدل المحتوى الحقيقي.
 *
 * اللي بيتفحص:
 *   1. كل الصفحات: خريطة الموقع (sitemap.xml) + زحف على اللينكات الداخلية
 *      (الرئيسية، المقالات، الكورسات، الاختبارات، الأدوات، الألعاب، الصفحات).
 *   2. صفحات الاختبارات: /exams و/exams/<صف> و/exams/<صف>/exams/<مادة> (المقالات).
 *   3. ملفات الاختبارات: كل زرار «ابدأ الاختبار» في اللايف لازم ملفاته (.html و.json)
 *      تكون شغالة، وكل ملف في الريبو لازم يكون منشور وسليم.
 *   4. ملفات الموقع المساعدة: manifest.json وnotifications.json وrobots.txt.
 *
 * الاستخدام:
 *   node scripts/check-live.js                        # على الموقع الحي
 *   node scripts/check-live.js --base http://localhost:3000
 *   node scripts/check-live.js --json live-report.json --quiet
 *
 * الخروج بكود 1 لو فيه أي مشكلة.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const args = parseArgs(process.argv.slice(2));
const BASE = (args.base || process.env.SITE_BASE || 'https://eslamatef-sepia.vercel.app').replace(/\/+$/, '');
const ROOT = path.resolve(args.root || process.cwd());
const CONCURRENCY = Number(args.concurrency || 6);
const MAX_PAGES = Number(args.limit || 400);
const TIMEOUT = Number(args.timeout || 25000);
const QUIET = Boolean(args.quiet);

// الحد الأدنى لحجم الصفحة السليمة. صفحة الخطأ القديمة كانت 1652 بايت،
// وصفحات الخطأ الحالية للموقع بين 8 و27 كيلو، والصفحات الحقيقية فوق 34 كيلو.
const MIN_APP_PAGE = 12000;
const MIN_STATIC_PAGE = 3000;
const MIN_BANK_JSON = 2000;
const MIN_PLAYER_HTML = 5000;

const problems = [];
const warnings = [];
const checked = { pages: 0, examBanks: 0, examPlayers: 0, examArticles: 0, sitemap: 0 };
const banks = [];
const pageRows = [];

const problem = (url, kind, reason, extra) => problems.push(Object.assign({ url, kind, reason }, extra || {}));
const warning = (url, reason) => warnings.push({ url, reason });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- fetch

async function get(url, tries = 2) {
  let lastErr = '';
  for (let i = 0; i < tries; i++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), TIMEOUT);
    try {
      const res = await fetch(url, {
        redirect: 'follow',
        signal: ctl.signal,
        headers: { 'user-agent': 'codeai-site-check/1.0 (+live site verification)', 'cache-control': 'no-cache' },
      });
      const buf = Buffer.from(await res.arrayBuffer());
      return {
        status: res.status,
        finalUrl: res.url,
        contentType: res.headers.get('content-type') || '',
        bytes: buf.length,
        body: buf.toString('utf8'),
      };
    } catch (err) {
      lastErr = String((err && err.message) || err);
      if (i < tries - 1) await sleep(700);
    } finally {
      clearTimeout(timer);
    }
  }
  return { error: lastErr || 'fetch failed' };
}

async function pool(items, worker) {
  const out = new Array(items.length);
  let next = 0;
  const runners = new Array(Math.min(CONCURRENCY, items.length || 1)).fill(0).map(async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await worker(items[i], i);
    }
  });
  await Promise.all(runners);
  return out;
}

// ---------------------------------------------------------------- helpers

function titleOf(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? m[1].replace(/\s+/g, ' ').trim() : '';
}

const ERROR_TITLES = [/^404\b/i, /not found/i, /page could not be found/i, /^error\b/i, /غير موجود/, /مش موجود/];
const ERROR_BODY = [
  'DEPLOYMENT_NOT_FOUND',
  '404: NOT_FOUND',
  'The page could not be found',
  'This page could not be found',
  'Application error: a client-side exception',
];

/** فحص عام لأي صفحة HTML: الحالة، الحجم، عنوان الصفحة، وآثار صفحة الخطأ. */
function checkHtmlPage(route, res, minBytes) {
  if (res.error) return problem(route, 'fetch', res.error);
  if (res.status !== 200) return problem(route, 'status', `HTTP ${res.status} (${res.bytes} bytes)`);
  if (!/<html/i.test(res.body.slice(0, 3000))) return problem(route, 'not-html', `مش صفحة HTML (${res.bytes} bytes)`);
  if (res.bytes < minBytes) return problem(route, 'too-small', `${res.bytes} bytes — أقل من ${minBytes}، شكلها صفحة خطأ`);
  const t = titleOf(res.body);
  if (!t) return problem(route, 'no-title', 'الصفحة من غير <title>');
  if (ERROR_TITLES.some((re) => re.test(t))) return problem(route, 'error-page', `عنوان الصفحة "${t}"`);
  const marker = ERROR_BODY.find((m) => res.body.includes(m));
  if (marker) return problem(route, 'error-page', `جواها "${marker}"`);
  return null;
}

function extractLinks(html) {
  const out = [];
  const re = /href\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html))) out.push(m[1]);
  return out;
}

const SKIP_EXT = /\.(png|jpe?g|gif|webp|svg|ico|css|js|json|webmanifest|xml|txt|woff2?|ttf|mp4|mp3|pdf)$/i;

/** يحوّل لينك لمسار داخلي على نفس الموقع، أو null لو مش تابع للموقع/مش صفحة. */
function toRoute(href, fromRoute) {
  if (!href) return null;
  const h = String(href).trim();
  if (!h || h.startsWith('#') || /^(mailto:|tel:|javascript:|data:|sms:|whatsapp:)/i.test(h)) return null;
  let u;
  try {
    u = new URL(h, BASE + fromRoute);
  } catch {
    return null;
  }
  if (u.origin !== new URL(BASE).origin) return null;
  let p = u.pathname;
  if (p.startsWith('/api/') || p.startsWith('/admin')) return null;
  if (p.startsWith('/exams/files/')) return null; // بتتفحص في مسار مستقل
  if (SKIP_EXT.test(p)) return null;
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p || '/';
}

function classify(route) {
  if (/\.html?$/i.test(route)) return 'static';
  if (/^\/(profile|quiz|challenge|recording)(\/|$)/.test(route)) return 'static';
  return 'app';
}

// ---------------------------------------------------------------- data

function loadExams() {
  const file = path.join(ROOT, 'server/data/exams.json');
  if (!fs.existsSync(file)) {
    warning('server/data/exams.json', 'مش موجود في الشيك أوت — الاعتماد على اللي الموقع بيعرضه');
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    problem('server/data/exams.json', 'bad-json', 'مش JSON صالح');
    return null;
  }
}

function repoExamFiles() {
  if (args['exam-files-list'] && fs.existsSync(args['exam-files-list'])) {
    return fs.readFileSync(args['exam-files-list'], 'utf8').split('\n').map((s) => s.trim()).filter(Boolean);
  }
  const dir = path.join(ROOT, 'web/exams/files');
  if (fs.existsSync(dir)) return fs.readdirSync(dir);
  return [];
}

async function loadSitemap() {
  const res = await get(`${BASE}/sitemap.xml`, 3);
  if (res.error || res.status !== 200) {
    problem('/sitemap.xml', 'sitemap', res.error || `HTTP ${res.status}`);
    return [];
  }
  const locs = [...res.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
  const routes = locs
    .map((loc) => {
      try {
        const u = new URL(loc);
        return u.origin === new URL(BASE).origin ? u.pathname.replace(/\/+$/, '') || '/' : null;
      } catch {
        return null;
      }
    })
    .filter(Boolean);
  checked.sitemap = routes.length;
  if (!routes.length) problem('/sitemap.xml', 'sitemap', 'خريطة الموقع فاضية');
  return routes;
}

// ---------------------------------------------------------------- صفحات الاختبارات

/**
 * بتفتح /exams وكل صف وكل مقال اختبار، وبتجمع منها:
 *   - لينك زرار «ابدأ الاختبار» وملفاته (html + bank)
 *   - كل مقال بيقول «الاختبار مش متاح دلوقتي»
 */
async function checkExamPages(exams, repoFiles) {
  const repoSet = new Set(repoFiles);
  const grades = exams ? [...new Set(exams.exams.map((e) => e.grade))] : null;
  const jobs = [];
  if (grades) {
    jobs.push({ route: '/exams', type: 'index' });
    for (const g of grades) jobs.push({ route: `/exams/${g}`, type: 'grade' });
    // The exam article lives at the canonical /exams/<grade>/exams/<subject>; the short form 301s there.
    for (const e of exams.exams) jobs.push({ route: `/exams/${e.grade}/exams/${e.subject}`, type: 'exam', exam: e });
  } else {
    jobs.push({ route: '/exams', type: 'index' });
  }

  const discovered = new Map(); // route -> {type, exam}
  const notReady = new Set();

  await pool(jobs, async (job) => {
    const res = await get(BASE + job.route);
    const bad = checkHtmlPage(job.route, res, MIN_APP_PAGE);
    if (bad) return bad;
    if (job.type === 'exam') {
      checked.examArticles++;
      const e = job.exam;
      const body = res.body;
      const start = body.match(/href="(\/exams\/files\/[^"]+)"/);
      if (start) {
        const html = start[1].split('?')[0];
        discovered.set(html, { type: 'player', file: path.basename(html), exam: e });
        const bankParam = (start[1].match(/[?&]bank=([^&"]+)/) || [])[1];
        const bankRoute = bankParam ? `/exams/files/${bankParam}` : html.replace(/\.html$/, '.json');
        discovered.set(bankRoute, { type: 'bank', file: path.basename(bankRoute), exam: e });
      } else if (/الاختبار مش متاح دلوقتي/.test(body)) {
        notReady.add(e.file);
      } else {
        problem(job.route, 'no-start', 'المقال من غير زرار بدء ومن غير رسالة إن الاختبار مش متاح');
      }
      if (e.article && e.article.title && !body.includes(String(e.article.title).slice(0, 40))) {
        problem(job.route, 'missing-article', 'عنوان المقال مش ظاهر في الصفحة');
      }
    } else if (job.type === 'index') {
      // صفحة الاختبارات لازم تعرض الصفوف
      if (!/اختبارات|اختبار/.test(res.body)) problem(job.route, 'empty-index', 'صفحة الاختبارات من غير محتوى');
    }
    return null;
  });

  // مقارنة بالريبو (لو الشيك أوت فيه بيانات الاختبارات)
  if (exams) {
    for (const e of exams.exams) {
      const hasFiles = repoSet.has(`${e.file}.html`) && repoSet.has(`${e.file}.json`);
      if (hasFiles && !discovered.has(`/exams/files/${e.file}.html`)) {
        warning(`/exams/${e.grade}/${e.subject}`, `ملفات ${e.file} موجودة في الريبو بس المقال مش بيعرض زرار البدء`);
      }
      if (!hasFiles && discovered.has(`/exams/files/${e.file}.html`)) {
        warning(`/exams/${e.grade}/${e.subject}`, `المقال بيعرض ${e.file} وملفاته مش في الريبو`);
      }
    }
    for (const f of repoSet) {
      const route = `/exams/files/${f}`;
      if (!discovered.has(route)) discovered.set(route, { type: /\.json$/i.test(f) ? 'bank' : 'player', file: f, exam: null });
    }
  }

  return { discovered, notReady };
}

/** بتفحص ملفات الاختبارات: البنك لازم يكون JSON فيه أسئلة، واللاعب صفحة فيها سكربت. */
async function checkExamFiles(discovered) {
  const jobs = [...discovered.entries()].map(([route, meta]) => ({ route, ...meta }));
  await pool(jobs, async (job) => {
    const res = await get(BASE + job.route);
    if (job.type === 'bank') {
      checked.examBanks++;
      if (res.error) return problem(job.route, 'fetch', res.error);
      if (res.status !== 200) return problem(job.route, 'status', `HTTP ${res.status} (${res.bytes} bytes)`);
      if (res.bytes < MIN_BANK_JSON) return problem(job.route, 'too-small', `${res.bytes} bytes — مش بنك أسئلة`);
      let data;
      try {
        data = JSON.parse(res.body);
      } catch {
        return problem(job.route, 'bad-json', `مش JSON صالح (${res.bytes} bytes)`);
      }
      const qs = Array.isArray(data.questions) ? data.questions : [];
      if (!qs.length) return problem(job.route, 'empty-bank', 'مفيش أسئلة في البنك');
      const bad = qs.filter((q) => !q || typeof q.q !== 'string' || !Array.isArray(q.options) || q.options.length < 2 || typeof q.answer !== 'number');
      if (bad.length) return problem(job.route, 'bad-questions', `${bad.length} سؤال ناقص/مكسور من ${qs.length}`);
      banks.push({ route: job.route, questions: qs.length, declared: job.exam ? job.exam.questions : null });
      if (job.exam && Number(job.exam.questions) && Number(job.exam.questions) !== qs.length) {
        warning(job.route, `البيانات بتقول ${job.exam.questions} سؤال والبنك فيه ${qs.length}`);
      }
      return null;
    }
    checked.examPlayers++;
    if (res.error) return problem(job.route, 'fetch', res.error);
    if (res.status !== 200) return problem(job.route, 'status', `HTTP ${res.status} (${res.bytes} bytes)`);
    if (res.bytes < MIN_PLAYER_HTML) return problem(job.route, 'too-small', `${res.bytes} bytes — مش لاعب اختبار`);
    if (!/<html/i.test(res.body.slice(0, 3000))) return problem(job.route, 'not-html', 'مفيش <html>');
    if (!/<script/i.test(res.body)) return problem(job.route, 'no-script', 'اللاعب من غير سكربت');
    const marker = ERROR_BODY.find((m) => res.body.includes(m));
    if (marker) return problem(job.route, 'error-page', `جواها "${marker}"`);
    return null;
  });
}

// ---------------------------------------------------------------- ملفات الموقع

async function checkAssets() {
  const jobs = [
    { route: '/manifest.json', type: 'json' },
    { route: '/notifications.json', type: 'json' },
    { route: '/robots.txt', type: 'text' },
  ];
  await pool(jobs, async (job) => {
    const res = await get(BASE + job.route);
    if (res.error) return problem(job.route, 'fetch', res.error);
    if (res.status !== 200) return problem(job.route, 'status', `HTTP ${res.status}`);
    if (job.type === 'json') {
      try {
        JSON.parse(res.body);
      } catch {
        problem(job.route, 'bad-json', `مش JSON صالح (${res.bytes} bytes)`);
      }
    }
    if (job.route === '/robots.txt' && !/sitemap:/i.test(res.body)) warning(job.route, 'مفيش سطر Sitemap');
    return null;
  });
}

// ---------------------------------------------------------------- زحف الصفحات

async function crawl(seeds) {
  const seen = new Set();
  let queue = [...new Set(seeds)].filter(Boolean);
  const found = [];
  while (queue.length && seen.size < MAX_PAGES) {
    const batch = queue.filter((r) => !seen.has(r)).slice(0, 12);
    if (!batch.length) break;
    batch.forEach((r) => seen.add(r));
    const results = await pool(batch, async (route) => ({ route, res: await get(BASE + route) }));
    for (const { route, res } of results) {
      found.push(route);
      pageRows.push({ route, status: res.status || 0, bytes: res.bytes || 0 });
      checkHtmlPage(route, res, classify(route) === 'static' ? MIN_STATIC_PAGE : MIN_APP_PAGE);
      if (!res.error && res.status === 200) {
        for (const href of extractLinks(res.body)) {
          const r = toRoute(href, route);
          if (r && !seen.has(r) && !queue.includes(r)) queue.push(r);
        }
      }
    }
    queue = queue.filter((r) => !seen.has(r));
  }
  if (seen.size >= MAX_PAGES) warning('crawl', `اتوقفنا عند ${MAX_PAGES} صفحة`);
  return found;
}

// ---------------------------------------------------------------- main

async function main() {
  const started = Date.now();
  console.log(`فحص الموقع الحي: ${BASE}`);
  const exams = loadExams();
  const files = repoExamFiles();
  const sitemap = await loadSitemap();
  console.log(`خريطة الموقع: ${checked.sitemap} صفحة`);

  const { discovered, notReady } = await checkExamPages(exams, files);
  await checkExamFiles(discovered);
  console.log(`ملفات الاختبارات: ${checked.examBanks} بنك + ${checked.examPlayers} لاعب (${discovered.size} ملف)`);

  await checkAssets();

  const seeds = [
    '/', '/blog', '/courses', '/lessons', '/curricula', '/about', '/contact', '/privacy',
    '/exams', '/games', '/tools', '/read', '/app', '/profile', '/quiz', '/challenge', '/recording',
    ...sitemap,
  ];
  const crawled = await crawl(seeds);
  checked.pages = crawled.length;

  for (const r of sitemap) if (!crawled.includes(r)) problem(r, 'not-crawled', 'في خريطة الموقع بس متزارش');

  const report = {
    base: BASE,
    checkedAt: new Date().toISOString(),
    durationSeconds: Math.round((Date.now() - started) / 1000),
    totals: {
      pages: checked.pages,
      sitemapUrls: checked.sitemap,
      examBanks: checked.examBanks,
      examPlayers: checked.examPlayers,
      examArticles: checked.examArticles,
      examFiles: checked.examBanks + checked.examPlayers,
      examsWithoutFiles: notReady.size,
      problems: problems.length,
      warnings: warnings.length,
    },
    examsWithoutFiles: [...notReady],
    problems,
    warnings,
    banks,
    pages: pageRows.slice().sort((a, b) => a.bytes - b.bytes),
  };

  if (!QUIET) {
    console.log('');
    console.log(`صفحات: ${checked.pages} | بنوك أسئلة: ${checked.examBanks} | لاعبين: ${checked.examPlayers} | مقالات اختبارات: ${checked.examArticles}`);
    console.log(`مشاكل: ${problems.length} | تحذيرات: ${warnings.length}`);
    if (notReady.size) console.log(`اختبارات بتقول «مش متاح دلوقتي» (مقصود): ${[...notReady].join(', ')}`);
    if (problems.length) {
      console.log('\nالمشاكل:');
      for (const p of problems) console.log(`- ${p.url} — ${p.kind}: ${p.reason}`);
    }
    if (warnings.length) {
      console.log('\nتحذيرات:');
      for (const w of warnings) console.log(`- ${w.url} — ${w.reason}`);
    }
  }
  if (args.json) {
    fs.writeFileSync(args.json, JSON.stringify(report, null, 2));
    console.log(`\nالتقرير الكامل: ${args.json}`);
  }
  process.exitCode = problems.length ? 1 : 0;
  return report;
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    out[key] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
  }
  return out;
}

main().catch((err) => {
  console.error('فشل الفحص:', err);
  process.exit(2);
});
