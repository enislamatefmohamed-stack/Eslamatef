// api/_lib/sanitize.js  -  the scrubber every piece of pasted HTML goes through before it is
// stored and again before it is rendered. Only a fixed set of tags survives, only a fixed set of
// attributes on them, and every URL has to be http(s), mailto, a site path or an anchor. Scripts,
// styles, frames, forms, event handlers, javascript: and data: URLs are removed, not escaped.
const ALLOWED = new Set([
  'p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'h5',
  'blockquote', 'a', 'img', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'code', 'pre',
  'span', 'div', 'hr', 'figure', 'figcaption', 'sub', 'sup',
]);
const ATTRS = {
  a: ['href', 'title'],
  img: ['src', 'alt', 'title', 'width', 'height'],
  td: ['colspan', 'rowspan'],
  th: ['colspan', 'rowspan'],
};
const URL_ATTRS = new Set(['href', 'src']);
const DROP = 'script|style|iframe|object|embed|applet|form|input|button|select|option|textarea|link|meta|base|svg|math|template|noscript|frame|frameset';

function safeUrl(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^\/\//.test(s)) return s;
  if (/^\/[^/]/.test(s) || s === '/') return s;
  if (/^mailto:[^\s]+@[^\s]+$/i.test(s)) return s;
  if (/^#[\w-]*$/.test(s)) return s;
  return '';
}

function attrsOf(tag, rest) {
  const allowed = ATTRS[tag] || [];
  if (!allowed.length) return '';
  let out = '';
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let m;
  while ((m = re.exec(rest))) {
    const k = m[1].toLowerCase();
    if (allowed.indexOf(k) < 0) continue;
    let v = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : m[4]);
    if (URL_ATTRS.has(k)) {
      v = safeUrl(v);
      if (!v) continue;
    }
    v = String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    out += ' ' + k + '="' + v + '"';
  }
  return out;
}

function sanitizeHtml(input) {
  let s = String(input || '');
  if (!s) return '';
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  const block = new RegExp('<\\s*(' + DROP + ')\\b[\\s\\S]*?<\\s*\\/\\s*\\1\\s*>', 'gi');
  const single = new RegExp('<\\s*(?:' + DROP + ')\\b[^>]*\\/?>', 'gi');
  for (let i = 0; i < 3; i++) {
    s = s.replace(block, '').replace(single, '');
  }
  s = s.replace(/<\s*(\/?)\s*([a-zA-Z0-9]+)([^>]*)>/g, (m, close, name, rest) => {
    const tag = String(name).toLowerCase();
    if (!ALLOWED.has(tag)) return '';
    if (close) return '</' + tag + '>';
    const at = attrsOf(tag, rest || '');
    if (tag === 'img' && at.indexOf(' src=') < 0) return '';
    if (tag === 'a') return '<a' + at + ' target="_blank" rel="noopener nofollow">';
    if (tag === 'img') return '<img' + at + ' loading="lazy">';
    return '<' + tag + at + '>';
  });
  return s;
}

// A rough text version, used for card summaries and page descriptions.
function textOf(html) {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

module.exports = { sanitizeHtml, textOf, ALLOWED };
