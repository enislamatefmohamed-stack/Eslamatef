#!/usr/bin/env node
/**
 * verify-build.js — بوابة التحقق في البيلد: أي حاجة مكسورة توقف النشر.
 *
 * بيشتغل في آخر build.sh (على Vercel) قبل ما أي حاجة تتنشر، وبيمنع البيلد لو:
 *   1. ملف اختبار ناقص أو مكسور أو صفحة خطأ اتحفظت مكانه (نفس عطل ١٦٥٢ بايت).
 *   2. صفحة من web/ مش موجودة في المخرجات.
 *   3. صفحة HTML صغيرة بشكل غير طبيعي أو عنوانها 404 أو جواها نص صفحة خطأ.
 *   4. صفحة من صفحات الموقع بترندر غلط: بنشغّل نفس الهاندلرز اللي بتخدم الموقع
 *      (الرئيسية، المقالات، الكورسات، الاختبارات، الأدوات، صفحة /read) ونتأكد إن كل
 *      واحدة بترجع 200 بمحتوى حقيقي — من غير أي شبكة.
 *
 * الاستخدام:
 *   node scripts/verify-build.js                 # على build/web
 *   node scripts/verify-build.js --dir build/web --quiet
 *   node scripts/verify-build.js --no-render     # فحص الملفات بس
 */
'use strict';

// The article title is rewritten at render time (thirty questions per attempt), so the guard has to
// compare against the same title the page will show, not the stored one.
const fixArticleTitle = (a, e) => {
  try {
    return require(path.join(ROOT, 'server/exams.js')).fixArticleCopy(a, e).title;
  } catch (_) { return a.title; }
};

const fs = require('fs');
const path = require('path');

const args = parseArgs(process.argv.slice(2));
const ROOT = path.resolve(args.root || process.cwd());
const OUT = path.resolve(ROOT, args.dir || 'build/web');
const QUIET = Boolean(args.quiet);
const RENDER = !args['no-render'];

const MIN_PAGE = 1000;
const MIN_BANK = 2000;
const MIN_PLAYER = 2000;
const MIN_RENDERED = 12000;

const problems = [];
const notes = [];
const problem = (where, reason) => problems.push({ where, reason });

const ERROR_MARKERS = ['DEPLOYMENT_NOT_FOUND', '404: NOT_FOUND', 'The page could not be found', 'This page could not be found'];
const ERROR_TITLES = [/^404\b/i, /not found/i, /page could not be found/i, /غير موجود/, /مش موجود/];

function walk(dir, base = dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, base, out);
    else out.push(path.relative(base, full));
  }
  return out;
}

function titleOf(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? m[1].replace(/\s+/g, ' ').trim() : '';
}

function checkHtmlFile(where, html, minBytes) {
  const bytes = Buffer.byteLength(html);
  if (bytes < minBytes) return problem(where, `${bytes} bytes — أصغر من ${minBytes}`);
  if (!/<html/i.test(html.slice(0, 3000))) return problem(where, 'مفيش <html>');
  const t = titleOf(html);
  if (!t) return problem(where, 'من غير <title>');
  if (ERROR_TITLES.some((re) => re.test(t))) return problem(where, `عنوانها "${t}"`);
  const marker = ERROR_MARKERS.find((m) => html.includes(m));
  if (marker) return problem(where, `جواها "${marker}"`);
  return null;
}

// ---------------------------------------------------------------- 1. المخرجات

function checkOutput() {
  if (!fs.existsSync(OUT)) return problem(OUT, 'مجلد المخرجات مش موجود');
  const built = new Set(walk(OUT));

  // كل ملف في web/ لازم يكون اتنقل للمخرجات (ما عدا الصور الكبيرة اللي بتتولد لوحدها)
  const webDir = path.join(ROOT, 'web');
  if (fs.existsSync(webDir)) {
    for (const rel of walk(webDir)) {
      if (rel.startsWith('images/')) continue;
      if (!built.has(rel)) problem(`web/${rel}`, 'مش موجود في المخرجات');
    }
  }

  // كل صفحة HTML في المخرجات لازم تكون صفحة حقيقية
  // (ما عدا ملفات التحقق القصيرة زي ملف جوجل googleadd….html)
  const EXEMPT = /^googleadd[a-f0-9]+\.html$/i;
  for (const rel of built) {
    if (!/\.html?$/i.test(rel)) continue;
    if (EXEMPT.test(rel)) continue;
    const full = path.join(OUT, rel);
    const html = fs.readFileSync(full, 'utf8');
    checkHtmlFile(rel, html, MIN_PAGE);
  }
}

// ---------------------------------------------------------------- 2. ملفات الاختبارات

function checkExamFiles() {
  const dataFile = path.join(ROOT, 'server/data/exams.json');
  if (!fs.existsSync(dataFile)) return problem('server/data/exams.json', 'مش موجود');
  const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  const srcDir = path.join(ROOT, 'web/exams/files');
  const outDir = path.join(OUT, 'exams/files');
  const inRepo = fs.existsSync(srcDir) ? fs.readdirSync(srcDir) : [];
  const has = new Set(inRepo);
  let ok = 0;

  for (const e of data.exams || []) {
    const wantHtml = `${e.file}.html`;
    const wantJson = `${e.file}.json`;
    const repoHasIt = has.has(wantHtml) && has.has(wantJson);

    if (!repoHasIt) {
      // اختبار من غير ملفات: ممنوع تتنشر له ملفات وهمية (صفحة خطأ اتحفظت كأنها الملف)
      for (const f of [wantHtml, wantJson]) {
        if (fs.existsSync(path.join(outDir, f))) problem(`exams/files/${f}`, 'ملف منشور لاختبار ملفاته مش في الريبو');
      }
      continue;
    }

    for (const f of [wantHtml, wantJson]) {
      const src = path.join(srcDir, f);
      const out = path.join(outDir, f);
      if (!fs.existsSync(out)) {
        problem(`exams/files/${f}`, 'مش موجود في المخرجات');
        continue;
      }
      if (fs.statSync(src).size !== fs.statSync(out).size) problem(`exams/files/${f}`, 'حجمه في المخرجات مختلف عن الريبو');
    }

    const bankPath = path.join(outDir, wantJson);
    if (fs.existsSync(bankPath)) {
      const raw = fs.readFileSync(bankPath, 'utf8');
      if (Buffer.byteLength(raw) < MIN_BANK) problem(`exams/files/${wantJson}`, `${Buffer.byteLength(raw)} bytes — أصغر من ${MIN_BANK}`);
      else {
        try {
          const bank = JSON.parse(raw);
          const qs = Array.isArray(bank.questions) ? bank.questions : [];
          if (!qs.length) problem(`exams/files/${wantJson}`, 'مفيش أسئلة');
          const bad = qs.filter((q) => !q || typeof q.q !== 'string' || !Array.isArray(q.options) || q.options.length < 2 || typeof q.answer !== 'number');
          if (bad.length) problem(`exams/files/${wantJson}`, `${bad.length} سؤال ناقص من ${qs.length}`);
          if (Number(e.questions) && Number(e.questions) !== qs.length) {
            notes.push(`${wantJson}: البيانات بتقول ${e.questions} سؤال والبنك فيه ${qs.length}`);
          }
          ok++;
        } catch {
          problem(`exams/files/${wantJson}`, 'مش JSON صالح');
        }
      }
    }

    const playerPath = path.join(outDir, wantHtml);
    if (fs.existsSync(playerPath)) {
      const html = fs.readFileSync(playerPath, 'utf8');
      if (Buffer.byteLength(html) < MIN_PLAYER) problem(`exams/files/${wantHtml}`, `${Buffer.byteLength(html)} bytes — مش لاعب اختبار`);
      else checkHtmlFile(`exams/files/${wantHtml}`, html, MIN_PLAYER);
    }
  }

  const expected = (data.exams || []).filter((e) => has.has(`${e.file}.html`) && has.has(`${e.file}.json`)).length;
  notes.push(`ملفات اختبارات سليمة: ${ok}/${expected}`);
}

// ---------------------------------------------------------------- 3. رندر الصفحات

function render(handler, { query = {}, url = '/', host = 'eslamatef-sepia.vercel.app' }) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      headers: {},
      chunks: [],
      setHeader(k, v) {
        this.headers[String(k).toLowerCase()] = v;
      },
      getHeader(k) {
        return this.headers[String(k).toLowerCase()];
      },
      write(c) {
        this.chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c)));
      },
      end(c) {
        if (c) this.chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c)));
        resolve({ status: this.statusCode, body: Buffer.concat(this.chunks).toString('utf8'), headers: this.headers });
      },
    };
    const req = { method: 'GET', url, headers: { host, 'x-forwarded-host': host, 'x-forwarded-proto': 'https' }, query };
    Promise.resolve()
      .then(() => handler(req, res))
      .catch((err) => resolve({ status: 0, body: '', error: String((err && err.message) || err) }));
  });
}

async function checkRendered() {
  let site, read;
  try {
    site = require(path.join(ROOT, 'api/site.js'));
    read = require(path.join(ROOT, 'api/read.js'));
  } catch (err) {
    return problem('api', `الهاندلرز مش بتتحمّل: ${err.message}`);
  }
  const snapFile = path.join(ROOT, 'server/data/snapshot.json');
  let snap = { articles: [], courses: [] };
  if (!fs.existsSync(snapFile)) {
    // من غيره كل المقالات والكورسات بتختفي من الموقع
    problem('server/data/snapshot.json', 'مش موجود — المقالات والكورسات هتختفي');
  } else {
    try {
      snap = JSON.parse(fs.readFileSync(snapFile, 'utf8'));
    } catch {
      problem('server/data/snapshot.json', 'مش JSON صالح');
    }
    if (!(snap.articles || []).length) problem('server/data/snapshot.json', 'مفيش مقالات في السنابشوت');
  }

  const routes = [];
  routes.push({ url: '/', query: { p: 'home' }, must: 200, label: 'الرئيسية' });
  routes.push({ url: '/blog', query: { p: 'blog' }, must: 200, label: 'المقالات' });
  routes.push({ url: '/courses', query: { p: 'courses' }, must: 200, label: 'الكورسات' });
  for (const page of ['lessons', 'curricula', 'about', 'contact', 'privacy', 'app']) {
    routes.push({ url: `/${page}`, query: { p: 'pages', page }, must: 200, label: page });
  }
  routes.push({ url: '/games', query: { p: 'play', kind: 'games' }, must: 200, label: 'الألعاب' });
  routes.push({ url: '/tools', query: { p: 'play', kind: 'tools' }, must: 200, label: 'الأدوات' });
  routes.push({ url: '/read', query: { p: '' }, must: 200, label: '/read' });

  for (const a of snap.articles || []) {
    if (!a || !a._id) continue;
    routes.push({ url: `/blog/${a._id}`, query: { p: 'blog', id: a._id, clean: '1' }, must: 200, label: `مقال ${a._id}`, expect: a.title });
  }
  for (const c of snap.courses || []) {
    if (!c || !c._id) continue;
    routes.push({ url: `/courses/${c._id}`, query: { p: 'courses', course: c._id, clean: '1' }, must: 0, label: `كورس ${c._id}` });
  }
  routes.push({ url: '/exams', query: { p: 'exams' }, must: 200, label: 'الاختبارات' });

  const examsFile = path.join(ROOT, 'server/data/exams.json');
  if (fs.existsSync(examsFile)) {
    const ex = JSON.parse(fs.readFileSync(examsFile, 'utf8'));
    const grades = [...new Set((ex.exams || []).map((e) => e.grade))];
    for (const g of grades) routes.push({ url: `/exams/${g}`, query: { p: 'exams', grade: g }, must: 200, label: `صف ${g}` });
    for (const e of ex.exams || []) {
      routes.push({
        url: `/exams/${e.grade}/${e.subject}`,
        query: { p: 'exams', grade: e.grade, subject: e.subject },
        must: 200,
        label: `اختبار ${e.file}`,
        expect: e.article && e.article.title && fixArticleTitle(e.article, e),
      });
    }
  }

  let rendered = 0;
  for (const r of routes) {
    const handler = r.reader ? read : site;
    const res = await render(handler, { query: r.query, url: r.url });
    if (res.error) {
      problem(r.url, `${r.label}: الهاندلر رمى خطأ — ${res.error}`);
      continue;
    }
    if (r.must === 0 && (res.status === 404 || (res.status >= 300 && res.status < 400))) continue; // كورس مش منشور أو متقفل: بيحوّل أو 404 عن قصد
    if (res.status !== 200) {
      problem(r.url, `${r.label}: HTTP ${res.status}`);
      continue;
    }
    const bad = checkHtmlFile(r.url, res.body, MIN_RENDERED);
    if (bad) continue;
    if (r.expect && !res.body.includes(String(r.expect).slice(0, 40))) problem(r.url, `${r.label}: عنوان المحتوى مش ظاهر`);
    rendered++;
  }
  notes.push(`صفحات اترندرت: ${rendered}/${routes.length}`);
}

// ---------------------------------------------------------------- main

async function main() {
  checkOutput();
  checkExamFiles();
  if (RENDER) await checkRendered();

  if (!QUIET) {
    for (const n of notes) console.log('· ' + n);
    if (problems.length) {
      console.error(`\nفشل التحقق — ${problems.length} مشكلة:`);
      for (const p of problems) console.error(`- ${p.where} — ${p.reason}`);
      console.error('\nالنشر اتوقف. الموقع هيفضل على النسخة اللي شغالة.');
    } else {
      console.log('التحقق تمام: كل الصفحات وملفات الاختبارات سليمة.');
    }
  }
  process.exitCode = problems.length ? 1 : 0;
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
  console.error('فشل التحقق:', err);
  process.exit(1);
});
