// api/_lib/telegram.js  —  عمرو (تليجرام): صفحته في لوحة الإدارة.
// كارته على اللوحة الحقيقية: agentCards/telegram/cards/status في مشروع الموقع (eslam-atef-code-ai).
// الصفحة بتقرا نفس المستند ده وقت كل فتحة، فالكروت بتظهر بآخر حاجة الوكيل كتبها.
// (اللوحة القديمة ghorfet-el-edara اتمسحت، فمفيش أي قراءة منها هنا.)
module.exports = function build(deps) {
  const adminDoc = deps.adminDoc, esc = deps.esc;
  // قراءة الكارت بالسيرفر (حساب الخدمة) — الصفحة عامة من غير تسجيل دخول.
  const readCardServer = deps.readCard || null;

  const CSS = `<style>
body{background:radial-gradient(1100px 260px at 82% -70px,rgba(56,189,248,.30),transparent 72%),radial-gradient(900px 220px at 12% -80px,rgba(129,140,248,.22),transparent 72%),linear-gradient(180deg,#EAF4FF 0,#F5FAFF 300px,#F8FBFF 100%);background-repeat:no-repeat;background-attachment:fixed}
.aw{max-width:780px;margin:0 auto;padding:14px 12px 46px}
.top{display:flex;align-items:center;gap:11px;background:#fff;border:1px solid #E6EFF8;border-radius:18px;padding:12px 14px}
.top img{width:46px;height:46px;border-radius:50%;object-fit:cover;flex:none;background:#E0F2FE}
.top .avfb{width:46px;height:46px;border-radius:50%;flex:none;display:grid;place-items:center;background:#E0F2FE;color:#0369A1;font-size:17px;font-weight:900}
.top b{display:block;font-size:15.5px;font-weight:900}
.top small{display:block;font-size:12px;color:#64748B;font-weight:700;margin-top:1px}
.top .lo{margin-inline-start:auto;font-size:12px;font-weight:800;color:#0F172A;background:#F1F5F9;border:1px solid #E2E8F0;border-radius:10px;padding:7px 11px;text-decoration:none}
.meta{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}
.meta span{background:#fff;border:1px solid #E6EFF8;border-radius:12px;padding:8px 11px;font-size:12px;font-weight:800;color:#475569}
.meta span b{color:#0369A1;font-weight:900}
.ro{margin-top:10px;font-size:12px;font-weight:800;color:#475569;background:#F1F5F9;border:1px solid #E2E8F0;border-radius:11px;padding:8px 11px;text-align:center}
.cd{background:#fff;border:1px solid #E6EFF8;border-radius:18px;padding:0;margin-top:12px;overflow:hidden}
.cdh{display:flex;align-items:center;gap:9px;padding:13px 14px;border-bottom:1px solid #F1F5F9}
.cdh .dot{width:9px;height:9px;border-radius:50%;background:#0284C7;flex:none}
.cdh h2{font-size:14.5px;font-weight:900;margin:0;flex:1}
.stamp{font-size:10.5px;font-weight:800;color:#64748B;background:#F1F5F9;border-radius:999px;padding:4px 9px;white-space:nowrap}
.cdb{padding:12px 14px 14px}
.vrow{border:1px solid #EDF2F8;border-radius:13px;padding:11px;margin-bottom:9px;background:#FCFDFF}
.vrow:last-child{margin-bottom:0}
.vdate{font-size:11.5px;font-weight:900;color:#64748B;padding:2px 4px 8px}
.vh{display:flex;align-items:flex-start;gap:8px;margin-bottom:6px}
.vh b{font-size:13px;font-weight:900;color:#0F172A;flex:1;line-height:1.6;word-break:break-word}
.vt{font-size:10.5px;font-weight:900;color:#0369A1;background:#EAF6FE;border:1px solid #BAE6FD;border-radius:999px;padding:3px 8px;white-space:nowrap;flex:none}
.vt.ok{color:#047857;background:#ECFDF5;border-color:#A7F3D0}
.vn{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:11.5px;font-weight:800;color:#64748B}
.vn a{color:#0369A1;font-weight:900;text-decoration:none}
.empty{font-size:12.5px;font-weight:800;color:#94A3B8;background:#F8FAFC;border:1px dashed #E2E8F0;border-radius:11px;padding:14px;text-align:center}
.err{background:#fff;border:1px solid #FECACA;border-radius:16px;padding:16px 14px;margin-top:12px;font-size:13px;font-weight:800;color:#B91C1C;text-align:center}
</style>`;

  function val(v) {
    if (!v || typeof v !== 'object') return '';
    if ('stringValue' in v) return v.stringValue;
    if ('timestampValue' in v) return v.timestampValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('booleanValue' in v) return v.booleanValue;
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
    if ('mapValue' in v) {
      const o = {};
      const f = v.mapValue.fields || {};
      Object.keys(f).forEach((k) => { o[k] = val(f[k]); });
      return o;
    }
    return '';
  }

  async function readCard(board) {
    const url = `https://firestore.googleapis.com/v1/projects/${board.project}/databases/(default)/documents/${board.collection}/${board.doc}?key=${board.key}`;
    const r = await fetch(url, { cache: 'no-store' });
    if (r.status === 404) return null;          // مفيش كارت لسه — الصفحة بتعرض الحالة الفاضية
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const out = {};
    const f = (j && j.fields) || {};
    Object.keys(f).forEach((k) => { out[k] = val(f[k]); });
    return out;
  }

  // الأرقام والوقت بالعربي زي باقي اللوحة.
  function arDate(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const day = new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long' }).format(d);
    const time = new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit', hour12: true }).format(d);
    return day + '، ' + time;
  }

  function row(r) {
    const t = String(r.t || '').trim(), v = String(r.v || '').trim(), n = String(r.n || '').trim();
    if (!t && !v && !n) return '';
    const link = (n.match(/https?:\/\/[^\s]+/) || [''])[0];
    const label = link ? n.replace(link, '').replace(/[·\-–]\s*$/, '').trim() : n;
    const ok = /^(شغال|متصل|نشط)$/.test(v);
    if (!t && !v && n) return `<div class="vdate">${esc(n)}</div>`;
    return '<div class="vrow">'
      + (v ? '<div class="vh">' + (t ? `<span class="vt${ok ? ' ok' : ''}">${esc(t)}</span>` : '') + `<b>${esc(v)}</b></div>` : (t ? `<div class="vh"><span class="vt${ok ? ' ok' : ''}">${esc(t)}</span></div>` : ''))
      + (n ? `<div class="vn">${label ? `<span>${esc(label)}</span>` : ''}${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">فتح الرابط ↗</a>` : ''}</div>` : '')
      + '</div>';
  }

  function sections(status) {
    const rows = Array.isArray(status) ? status : [];
    const out = [];
    let cur = null;
    rows.forEach((r) => {
      if (r && typeof r === 'object' && r.h) { cur = { title: String(r.h), rows: [] }; out.push(cur); return; }
      if (!cur) { cur = { title: '', rows: [] }; out.push(cur); }
      cur.rows.push(r || {});
    });
    return out;
  }

  return async function renderTelegram(cfg) {
    const board = cfg.board || {};
    let card = null, err = '';
    try { card = readCardServer ? await readCardServer(board) : await readCard(board); }
    catch (e) { err = String((e && e.message) || e); }

    const avatar = cfg.photo === false
      ? `<span class="avfb">${esc(String(cfg.name || '؟').slice(0, 1))}</span>`
      : `<img src="/agents/${esc(cfg.slug || 'mostafa')}.webp" alt="">`;

    let inner = '';
    if (err) {
      inner += `<div class="err">مش قادر أقرأ الكارت من اللوحة دلوقتي (${esc(err)}). جرّب تحديث الصفحة.</div>`;
    } else if (!card) {
      inner += '<div class="empty" style="margin-top:12px">مفيش كارت متسجل على اللوحة لسه.</div>';
    } else {
      // الكارت الجديد على اللوحة شكله {title, rows:[{h,t,v,n}], stamp:{at}} — بنقراه زي القديم بالظبط.
      const src = Array.isArray(card.status) ? card.status : (Array.isArray(card.rows) ? card.rows : []);
      const secs = sections(src);
      if (secs.length && !secs[0].title) secs[0].title = card.title || 'الحالة';
      const stampRaw = card.updatedAt || (card.stamp && card.stamp.at) || '';
      const upd = stampRaw ? `<span class="stamp">آخر تحديث ${esc(arDate(stampRaw))}</span>` : '';
      secs.forEach((s, i) => {
        const body = s.rows.map(row).join('');
        inner += `<section class="cd">
          <div class="cdh"><span class="dot"${i ? ' style="background:#16A34A"' : ''}></span><h2>${esc(s.title || 'الحالة')}</h2>${i === 0 ? upd : ''}</div>
          <div class="cdb">${body || '<div class="empty">لسه مفيش حاجة متسجلة</div>'}</div>
        </section>`;
      });
      if (!secs.length) {
        inner += `<section class="cd"><div class="cdh"><span class="dot"></span><h2>${esc(card.title || 'الحالة')}</h2>${upd}</div>
          <div class="cdb"><div class="empty">لسه مفيش حاجة متسجلة</div></div></section>`;
      }
      const issues = Array.isArray(card.issues) ? card.issues.filter((x) => x && (x.title || x.name || (x.items || []).length)) : [];
      if (issues.length) {
        const body = issues.map((it) => `<div class="vrow"><div class="vh"><b>${esc(it.title || it.name || 'مشكلة')}</b></div>`
          + ((it.items || []).map((x) => `<div class="vn"><span>${esc(x)}</span></div>`).join(''))
          + (it.note ? `<div class="vn"><span>${esc(it.note)}</span></div>` : '') + '</div>').join('');
        inner += `<section class="cd"><div class="cdh"><span class="dot" style="background:#DC2626"></span><h2>المشاكل</h2></div><div class="cdb">${body}</div></section>`;
      }
    }

    const role = card && card.role ? card.role : '';
    const drive = card && typeof card.drive === 'string' ? card.drive : '';
    const meta = `<div class="meta">
      ${role ? `<span>الدور: <b>${esc(role)}</b></span>` : ''}
      <span>الدرايف: <b>${esc(drive || 'لا يوجد')}</b></span>
    </div>`;

    const body = `<div class="aw">
      <div class="top">
        ${avatar}
        <span><b>${esc(cfg.name)}</b><small>${esc(cfg.dept)} · ${esc(cfg.sub)}</small></span>
        <a class="lo" href="/admin/logout">خروج</a>
      </div>
      ${meta}
      <div class="ro">العرض للقراءة فقط — الكتابة على صاحب الكارت نفسه.</div>
      ${inner}
    </div>`;

    return adminDoc({
      title: cfg.name + ' · كروت الوكيل',
      email: '',
      css: CSS,
      body: body,
      scripts: '',
    });
  };
};
