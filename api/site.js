// api/site.js  -  one Serverless Function for every public page.
// Vercel's Hobby plan allows 12 Serverless Functions per deployment, and the pages
// (home, articles, courses, static pages, games/tools) are five of them. They live in
// server/ instead, and vercel.json routes each URL here with ?p=<page>.
const handlers = {
  home: require('../server/home'),
  blog: require('../server/blog'),
  courses: require('../server/courses'),
  pages: require('../server/pages'),
  exams: require('../server/exams'),
  play: require('../server/play'),
};

module.exports = async function handler(req, res) {
  const key = String((req.query && req.query.p) || 'home').toLowerCase();
  // The add form on the «تعليم» pages posts here; it is a write, so it never falls through to a page.
  if (key === 'edusave') return require('./_lib/edu').save(req, res);
  if (key === 'itemsave') return require('./_lib/edu').saveItem(req, res);
  if (key === 'itemsbulk') return require('./_lib/edu').saveBulk(req, res);
  if (key === 'playcode') return require('../server/play').playCode(req, res);
  const fn = handlers[key];
  if (!fn) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Not found');
  }
  return fn(req, res);
};
