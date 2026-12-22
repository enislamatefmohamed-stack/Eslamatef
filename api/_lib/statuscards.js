// api/_lib/statuscards.js  —  كارت الحالة وكارت المشاكل لوكيل، مقروءين من
// agentCards/<slug>/cards/<id> (قراءة عامة على الكروت) ومترندرين على أي صفحة وكيل.
// الحقول: rows = [{h} عنوان قسم | {t,v,n} صف]، و stamp.at وقت آخر تحديث.
const PROJECT = process.env.FIREBASE_PROJECT_ID || 'eslam-atef-code-ai';
const KEY = process.env.FIREBASE_API_KEY || 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function fmt(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d).reduce((a, x) => (a[x.type] = x.value, a), {});
  let h = Number(p.hour);
  const ap = h >= 12 ? 'م' : 'ص';
  h = h % 12 || 12;
  return 'يوم ' + Number(p.day) + ' ' + MONTHS[Number(p.month) - 1] + ' ' + p.year + ' الساعة ' + h + ':' + p.minute + ' ' + ap;
}

const CSS = `<style>
.sc{margin-top:12px;background:#fff;border:1px solid #E6EFF8;border-radius:18px;overflow:hidden}
.sc .sch{display:flex;align-items:center;gap:9px;padding:13px 14px;border-bottom:1px solid #F1F5F9}
.sc .sch i{width:9px;height:9px;border-radius:50%;flex:none}
.sc .sch h2{font-size:14.5px;font-weight:900;margin:0;flex:1}
.sc .st{font-size:10.5px;font-weight:800;color:#64748B;background:#F1F5F9;border-radius:999px;padding:4px 9px;white-space:nowrap;max-width:58%;overflow:hidden;text-overflow:ellipsis}
.sc .st.none{color:#94A3B8;background:#F6F8FB}
.sc .scb{padding:12px 14px 14px}
.sc .h{font-size:12.5px;font-weight:900;color:#0369A1;background:#EAF6FE;border:1px solid #BAE6FD;border-radius:10px;padding:8px 10px;margin-bottom:9px}
.sc .r{font-size:12.5px;font-weight:700;color:#334155;line-height:1.75;margin-bottom:9px}
.sc .r b{font-weight:900;color:#0F172A}
.sc .wait{font-size:12.5px;font-weight:800;color:#94A3B8;background:#F8FAFC;border:1px dashed #E2E8F0;border-radius:11px;padding:14px;text-align:center}
</style>`;

function val(f) {
  if (!f) return null;
  if (f.stringValue !== undefined) return f.stringValue;
  if (f.integerValue !== undefined) return Number(f.integerValue);
  if (f.booleanValue !== undefined) return f.booleanValue;
  if (f.timestampValue !== undefined) return f.timestampValue;
  if (f.arrayValue !== undefined) return (f.arrayValue.values || []).map(val);
  if (f.mapValue !== undefined) {
    const o = {};
    const fl = f.mapValue.fields || {};
    for (const k in fl) o[k] = val(fl[k]);
    return o;
  }
  return null;
}

async function readCard(slug, id) {
  try {
    const r = await fetch(`${BASE}/agentCards/${encodeURIComponent(slug)}/cards/${encodeURIComponent(id)}?key=${KEY}`);
    if (!r.ok) return null;
    const j = await r.json();
    const f = j.fields || {};
    const rows = val(f.rows) || [];
    const stamp = val(f.stamp) || {};
    return { rows, at: stamp.at || null, title: val(f.title) || '' };
  } catch (e) { return null; }
}

function rowsHtml(rows, esc) {
  return rows.map((r) => {
    if (!r) return '';
    if (r.h) return `<div class="h">${esc(r.h)}</div>`;
    const t = r.t ? `<b>${esc(r.t)}${r.n ? ':' : ''}</b> ` : '';
    const v = r.v ? esc(r.v) : '';
    const n = r.n ? ` <b>${esc(r.n)}</b>` : '';
    return `<div class="r">${t}${v}${n}</div>`;
  }).join('');
}

// cards = [[id, title, dotColor], ...] — returns the html for all of them.
async function render(slug, cards, esc) {
  const docs = await Promise.all(cards.map((c) => readCard(slug, c[0])));
  const body = docs.map((d, i) => {
    const [id, title, dot] = cards[i];
    const at = d && d.at ? fmt(d.at) : '';
    const rows = d && d.rows && d.rows.length ? rowsHtml(d.rows, esc) : '<div class="wait">لسه مفيش تحديث — الكارت مستني صاحبه يكتبه</div>';
    return `<div class="sc"><div class="sch"><i style="background:${dot || '#0284C7'}"></i><h2>${esc(title)}</h2>`
      + `<span class="st${at ? '' : ' none'}">${at ? 'آخر تحديث: ' + esc(at) : 'لسه مفيش تحديث'}</span></div>`
      + `<div class="scb">${rows}</div></div>`;
  }).join('');
  return CSS + body;
}

module.exports = { render, readCard, fmt };
