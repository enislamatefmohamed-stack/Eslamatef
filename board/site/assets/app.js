/* لوحة أقسام Code&AI — بناء جديد.
   مصدر واحد: Firestore. مفيش بيانات ثابتة ولا fallback بأرقام قديمة.
   قراءة لايف بـ onSnapshot على مجموعة cards (وكلاء آدم)، وقراءة فقط على agentCards (وكلاء آسر). */
(function () {
  var M = window.BOARD_META;
  var AG = window.AGENTS || [];
  var byId = {}; AG.forEach(function (a) { byId[a.id] = a; });
  var LIVE = { cards: {}, agentCards: {}, ready: { cards: false, agentCards: false }, err: {} };
  var CAN = false;
  var SELD = null;

  /* ---------- helpers ---------- */
  var EMAIL = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;
  function mask(s) {
    if (typeof s !== "string") return s;
    return s.replace(EMAIL, function (m) {
      var p = m.split("@"); var u = p[0]; var d = p[1];
      return (u.length <= 3 ? u.slice(0, 1) + "…" : u.slice(0, 3) + "…") + "@" + d;
    });
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var ARD = "٠١٢٣٤٥٦٧٨٩";
  function ar2(n) { return String(n == null ? 0 : n).replace(/[0-9]/g, function (x) { return ARD[+x]; }); }
  var dfDay = new Intl.DateTimeFormat("ar-EG", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
  function fmtDay(iso) {
    if (!iso) return "—";
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
    if (!m) return String(iso);
    return dfDay.format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])));
  }
  var URL_RE = /(https?:\/\/[^\s<>"]+)/g;
  function linkify(text) {
    if (!text) return "";
    return esc(text).replace(URL_RE, function (u) {
      var clean = u.replace(/[.,،)]+$/, "");
      return '<a class="inl" href="' + clean + '" target="_blank" rel="noopener">افتح اللينك</a>';
    });
  }
  var TZ = "Africa/Cairo";
  var df = new Intl.DateTimeFormat("ar-EG", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" });
  var tf = new Intl.DateTimeFormat("ar-EG", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true });
  function d(dt) { return dt ? df.format(dt) : "—"; }
  function t(dt) { return dt ? tf.format(dt) : "—"; }
  function dt(dt) { return dt ? d(dt) + " · " + t(dt) : "—"; }
  function toDate(v) {
    if (!v) return null;
    if (v instanceof Date) return v;
    if (typeof v.toDate === "function") return v.toDate();
    if (typeof v === "object" && typeof v.seconds === "number") return new Date(v.seconds * 1000);
    var x = new Date(v); return isNaN(x) ? null : x;
  }

  /* ---------- normalize ---------- */
  function normAdam(id, data) {
    var a = byId[id] || {};
    var status = [];
    (data.status || []).forEach(function (r) {
      if (!r) return;
      if (r.h) status.push({ k: "h", text: mask(r.h) });
      else if (r.t && (r.v || r.n)) status.push({ k: "i", label: mask(r.t), value: mask(r.v || ""), note: mask(r.n || ""), at: toDate(r.at), mig: !!r.mig });
      else if (r.t) status.push({ k: "n", text: mask(r.t) });
      else if (r.n) status.push({ k: "n", text: mask(r.n) });
    });
    var issues = (data.issues || []).map(function (r) {
      return { t: mask(typeof r === "string" ? r : (r.t || r.text || "")), n: mask((r && r.n) || ""), at: toDate(r && r.at), mig: !!(r && r.mig) };
    }).filter(function (r) { return r.t; });
    var days = (data.days || []).map(function (d) {
      return { d: d.d, label: mask(d.label || ""), value: mask(d.value || ""), note: mask(d.note || ""), at: toDate(d.at) };
    });
    var occ = (data.occasions || []).map(function (o) {
      if (typeof o === "string") return { name: mask(o) };
      return {
        date: o.date || "", name: mask(o.name || ""), headline: mask(o.headline || ""),
        subline: mask(o.subline || ""), status: mask(o.status || ""), note: mask(o.note || ""),
        audio: mask(o.reel_audio || ""), verified: o.verified_at || "",
        img: o.images_original || 0, imgT: o.images_with_text || 0,
        reels: o.reels_new_style || 0, reelsOld: o.reels_old_style_kept || 0
      };
    }).filter(function (o) { return o.name; });
    var occMeta = data.occasionsMeta || null;
    var occFrom = data.occasionsFrom || null;
    if (occFrom && LIVE.cards[occFrom]) {
      var src = LIVE.cards[occFrom];
      if (!occ.length && (src.occasions || []).length) {
        occ = (src.occasions || []).map(function (o) {
          return {
            date: o.date || "", name: mask(o.name || ""), headline: mask(o.headline || ""),
            subline: mask(o.subline || ""), status: mask(o.status || ""), note: mask(o.note || ""),
            audio: mask(o.reel_audio || ""), verified: o.verified_at || "",
            img: o.images_original || 0, imgT: o.images_with_text || 0,
            reels: o.reels_new_style || 0, reelsOld: o.reels_old_style_kept || 0
          };
        }).filter(function (o) { return o.name; });
        occMeta = src.occasionsMeta || null;
      }
    }
    return {
      id: id, owner: "adam",
      name: mask(data.name || a.name || id),
      label: mask(data.label || a.label || ""),
      role: mask(data.role || a.role || ""),
      dept: data.dept || a.dept || "",
      photo: data.photo || a.photo || "",
      summary: mask(data.summary || ""),
      status: status, issues: issues, days: days, occasions: occ, occMeta: occMeta, occFrom: occFrom,
      drive: mask(data.drive || ""),
      seoReport: data.seoReport || null,
      paused: data.paused || null,
      seoApproval: data.seoApproval || null,
      links: (data.links || []).filter(function (l) { return l && l.u && l.ok === true; })
        .map(function (l) { return { t: mask(l.t || "درايف"), u: String(l.u), k: l.k || "" }; }),
      updatedAt: toDate(data.updatedAt),
      sourceReadAt: toDate(data.lastSourceReadAt),
      hasData: true
    };
  }
  function normAser(id, data) {
    var a = byId[id] || {};
    var status = [];
    (data.status || []).forEach(function (r) {
      if (!r) return;
      if (r.head) status.push({ k: "h", text: mask(r.head) });
      else if (r.label || r.value) status.push({ k: "i", label: mask(r.label || ""), value: mask(r.value || ""), note: mask(r.note || ""), at: toDate(data.lastUpdate) });
    });
    var issues = (data.issues || []).map(function (r) {
      return { t: mask(typeof r === "string" ? r : (r.t || r.text || r.label || "")), at: toDate(data.lastUpdate) };
    }).filter(function (r) { return r.t; });
    return {
      id: id, owner: "aser",
      name: mask(data.name || a.name || id),
      label: mask(a.label || ""),
      role: mask(a.role || ""),
      dept: data.dept || a.dept || "",
      photo: a.photo || "",
      summary: mask(data.notes || ""),
      drive: "", links: [], days: [], occasions: [],
      status: status, issues: issues,
      updatedAt: toDate(data.lastUpdate) || toDate(data.updatedAt),
      sourceReadAt: null,
      hasData: true
    };
  }
  function emptyCard(id) {
    var a = byId[id] || {};
    return { id: id, owner: a.owner || "adam", name: a.name || id, label: a.label || "", role: a.role || "",
      dept: a.dept || "", photo: a.photo || "", summary: "", status: [], issues: [],
      drive: "", links: [], days: [], occasions: [], occMeta: null, occFrom: null, updatedAt: null, sourceReadAt: null, hasData: false };
  }
  function card(id) {
    var a = byId[id] || {};
    if (a.owner === "aser") {
      var raw = LIVE.agentCards[id];
      return raw ? normAser(id, raw) : emptyCard(id);
    }
    var c = LIVE.cards[id];
    return c ? normAdam(id, c) : emptyCard(id);
  }
  function agentsOf(dept) { return AG.filter(function (a) { return a.dept === dept; }).map(function (a) { return a.id; }); }
  function agentsOfOwner(owner) { return AG.filter(function (a) { return a.owner === owner; }).map(function (a) { return a.id; }); }

  /* ---------- header ---------- */
  function header() {
    var p = location.pathname.replace(/\/+$/, "") || "/";
    var home = p === "/" || p === "/index.html";
    var adm = p.indexOf("admin") >= 0;
    return '<div class="hn-top"><a class="hn-brand" href="/"><span class="hn-logo">E</span>' +
      '<span class="hn-name">لوحة أقسام Code&amp;AI</span></a><nav class="hn-nav">' +
      '<a class="hn-btn' + (home ? " on" : "") + '" href="/">الصفحة الرئيسية</a>' +
      '<a class="hn-btn' + (adm ? " on" : "") + '" href="/admin">الإدارة</a></nav></div>';
  }

  /* ---------- views ---------- */
  function viewHome() {
    var h = '<div class="wrap"><div class="ph"><h1>لوحة أقسام Code&amp;AI</h1>' +
      '<p>كل قسم بيفتح على وكلائه، وكل وكيل بيكتب كارته بنفسه. الأرقام بتظهر لايف من غير تحديث للصفحة.</p></div>';
    h += '<div class="trees">';
    ["adam", "aser"].forEach(function (o) {
      var dir = M.directors[o];
      h += '<div class="tree"><div class="tree-head"><img src="' + dir.photo + '" alt="' + esc(dir.name) + '">' +
        '<div><b>' + esc(dir.name) + '</b><span>' + esc(dir.role) + '</span></div></div><div class="branches">';
      Object.keys(M.depts).filter(function (k) { return M.depts[k].owner === o; })
        .sort(function (a, b) { return M.depts[a].order - M.depts[b].order; }).forEach(function (k) {
          var n = agentsOf(k).length;
          h += '<div class="branch"><a class="bcard" href="/' + k + '"><div><div class="t">' + esc(M.depts[k].name) +
            '</div><div class="s">' + n + ' وكيل</div></div><span class="n">فتح</span></a></div>';
        });
      h += '</div></div>';
    });
    h += '</div><div class="foot" id="foot"></div></div>';
    return h;
  }

  function viewDept(k) {
    var dep = M.depts[k];
    if (!dep) return '<div class="wrap"><div class="ph"><h1>قسم غير معروف</h1></div></div>';
    var h = '<div class="wrap"><div class="ph"><h1>' + esc(dep.name) + '</h1>' +
      '<p>' + (dep.owner === "adam" ? "أقسام آدم" : "أقسام آسر") + ' · ' + agentsOf(k).length + ' وكيل</p>' +
      '<div class="crumb"><a href="/">الصفحة الرئيسية</a> / ' + esc(dep.name) + '</div></div><div class="grid">';
    agentsOf(k).forEach(function (id) {
      var c = card(id);
      h += '<a class="acard" href="/agent-' + id + '"><img src="' + esc(c.photo || "assets/agents/" + id + ".png") + '" alt="' + esc(c.name) + '">' +
        '<div class="nm">' + esc(c.name) + '</div>' + (c.label ? '<div class="lb">' + esc(c.label) + '</div>' : '') +
        '<div class="rl">' + esc(c.role) + '</div></a>';
    });
    h += '</div></div>';
    return h;
  }

  function statusRows(c) {
    if (SELD && c.days && c.days.length) {
      var day = c.days.filter(function (x) { return x.d === SELD; })[0];
      if (day) {
        return '<div class="row"><div class="lab">' + esc(day.label) + '</div>' +
          '<div class="val">' + linkify(day.value || "—") + '</div>' +
          (day.note ? '<div class="note">' + linkify(day.note) + '</div>' : '') +
          (day.at ? '<span class="chk">آخر تحديث: ' + dt(day.at) + '</span>' : '') + '</div>';
      }
    }
    if (!c.status.length) return '<div class="empty">' + (c.hasData ? 'الوكيل لسه ما كتبش بنود في كارته.' : 'لسه مفيش تحديث من الوكيل.') + '</div>';
    var h = "";
    c.status.forEach(function (r, ri) { r.__i = ri;
      if (r.k === "h") { h += '<div class="h">' + esc(r.text) + '</div>'; return; }
      if (r.k === "n") { h += '<div class="row"><div class="val plain">' + esc(r.text) + '</div></div>'; return; }
      h += '<div class="row">' + (CAN ? '<span class="ed"><button data-act="ed-status" data-i="' + r.__i + '">تعديل</button><button data-act="rm-status" data-i="' + r.__i + '">حذف</button></span>' : '') +
        '<div class="lab">' + esc(r.label) + '</div>' +
        '<div class="val">' + linkify(r.value || "—") + '</div>' +
        (r.note ? '<div class="note">' + linkify(r.note) + '</div>' : '') +
        ((r.at && !r.mig) ? '<span class="chk">آخر تحديث: ' + dt(r.at) + '</span>' : '') + '</div>';
    });
    return h;
  }

  function viewAgent(id) {
    var a = byId[id];
    if (!a) return '<div class="wrap"><div class="ph"><h1>وكيل غير معروف</h1></div></div>';
    var c = card(id);
    var h = '<div class="wrap"><div class="crumb"><a href="/">الرئيسية</a> / <a href="/' + a.dept + '">' +
      esc(M.depts[a.dept].name) + '</a> / ' + esc(c.name) + '</div>';
    h += '<div class="hero"><img src="' + esc(c.photo || "assets/agents/" + id + ".png") + '" alt="">' +
      '<div class="hx"><b>' + esc(c.name) + '</b>' + (c.label ? '<span class="lb">' + esc(c.label) + '</span>' : '') +
      '<p>' + esc(c.role) + '</p>' + (c.drive ? '<div class="drv">درايف: <b>' + esc(c.drive) + '</b></div>' : '') + '</div>' +
      '<div class="upd"><b>' + (c.updatedAt ? dt(c.updatedAt) : "لسه مفيش تحديث") + '</b>' +
      (c.sourceReadAt ? 'آخر قراءة للمصدر: ' + dt(c.sourceReadAt) : (c.owner === "adam" ? "آخر قراءة للمصدر: —" : "مصدر آسر")) +
      '</div></div>';
    if (CAN) h += '<div class="ownbar"><span>إنت داخل كصاحب الصفحة — التعديلات بتتحفظ على طول.</span><button data-act="del-card">حذف الكارت بالكامل</button></div>';
    if (c.days && c.days.length) {
      var DAYNAMES = { sat: "السبت", sun: "الأحد", mon: "الاتنين", tue: "التلات", wed: "الأربع", thu: "الخميس", fri: "الجمعة" };
      h += '<div class="daybar"><span class="dl">أيام الأسبوع</span>' +
        c.days.map(function (dd) {
          return '<button data-act="day" data-d="' + dd.d + '" class="' + (SELD === dd.d ? "on" : "") + '">' + esc(DAYNAMES[dd.d] || dd.label) + '</button>';
        }).join("") +
        '<button data-act="day" data-d="" class="all' + (!SELD ? " on" : "") + '">كل الأيام</button></div>';
    }
    var anyMig = c.status.some(function (r) { return r.mig; }) || c.issues.some(function (i) { return i.mig; });
    if (c.paused) h += '<div class="migbar" style="border-color:#e0a800;background:#fff8e1;color:#7a5b00;font-weight:700">' + esc(c.paused) + '</div>';
    h += '<div class="cards2">';
    h += '<div class="panel"><h2><span class="dot ok"></span>كارت الحالة <span class="live" style="margin-inline-start:auto"><span class="pulse"></span>لايف</span>' +
      (CAN ? '<span class="ed2"><button data-act="add-status">+ صف</button><button data-act="add-head">+ عنوان</button></span>' : '') + '</h2>' +
      (anyMig ? '<div class="migbar">البنود دي منقولة من اللوحة القديمة زي ما الوكيل كتبها — تاريخ القراءة الحقيقي مذكور جوه كل بند، ومفيش طابع جديد اتحط عليها.</div>' : '') +
      (c.summary ? '<div class="row"><div class="val plain">' + esc(c.summary) + '</div></div>' : '') + statusRows(c) +
      (c.links.length ? '<div class="links">' + c.links.map(function (l) {
        return '<a class="lbtn" href="' + esc(l.u) + '" target="_blank" rel="noopener">' + esc(l.t) + (l.k ? ' · ' + esc(l.k) : '') + '</a>';
      }).join("") + '</div>' : '') + '</div>';
    h += '<div class="panel"><h2><span class="dot ' + (c.issues.length ? 'bad' : 'ok') + '"></span>كارت المشاكل' +
      (CAN ? '<span class="ed2"><button data-act="add-issue">+ مشكلة</button></span>' : '') + '</h2>';
    if (!c.issues.length) h += '<div class="empty">مفيش مشاكل مفتوحة.</div>';
    else c.issues.forEach(function (i, ii) { i.__i = ii;
      h += '<div class="iss"><span class="ic">!</span><div><div class="val plain">' + esc(i.t) + '</div>' +
        (i.n ? '<div class="note">' + esc(i.n) + '</div>' : '') +
        (CAN ? '<span class="ed"><button data-act="ed-issue" data-i="' + i.__i + '">تعديل</button><button data-act="rm-issue" data-i="' + i.__i + '">حذف</button></span>' : '') +
        (i.at ? '<div class="chk">مفتوحة من: ' + dt(i.at) + '</div>' : '') + '</div></div>';
    });
    h += '<h2 style="margin-top:18px"><span class="dot ok"></span>سجل التحديث</h2><div class="log" id="log">' +
      '<div>بيتحمّل…</div></div></div>';
    h += '</div></div>';
    if (id === "fady") {
      var rep = c.seoReport || null, apr = c.seoApproval || null;
      h += '<div class="panel" style="margin-top:16px"><h2><span class="dot ' + ((apr && apr.state === "approved") ? "ok" : "bad") + '"></span>تقرير تحسين السيو</h2>';
      if (rep && rep.summary) h += '<div class="row"><div class="val plain">' + esc(rep.summary) + '</div></div>';
      if (rep && rep.url) h += '<div class="row"><a class="lbtn" href="' + esc(rep.url) + '" target="_blank" rel="noopener">افتح التقرير</a></div>';
      else h += '<div class="empty">التقرير لسه بيتجهز — مفيش لينك متسجل.</div>';
      if (apr && apr.state === "approved") h += '<div class="chk">اتوافق عليه: ' + dt(toDate(apr.at)) + (apr.by ? ' · ' + esc(apr.by) : '') + '</div>';
      else if (apr && apr.state === "pending") h += '<div class="chk">مستني الموافقة</div>';
      else h += '<div class="chk">مفيش موافقة متسجلة</div>';
      h += '<div class="row">' + (CAN ? '<button data-act="seo-approve">موافقة</button>' : '<span class="note">الموافقة بتتكتب من إنستنتك لما تقول «موافق» — الزرار ده لصاحب الصفحة أو الأدمن بس.</span>') + '</div>';
      h += '</div>';
    }
    var showOcc = (id === "bilal" || id === "fares" || (c.occasions || []).length > 0);
    if (showOcc) {
    h += '<div class="panel" style="margin-top:16px"><h2><span class="dot ok"></span>المناسبات';
    if ((c.occasions || []).length) h += '<span class="cnt">' + ar2(c.occasions.length) + ' مناسبة</span>';
    h += '</h2>';
    if (!(c.occasions || []).length) {
      h += '<div class="empty">لسه مفيش مناسبات مسجلة في المستند.</div>';
    } else {
      var m = c.occMeta || {};
      h += '<div class="occmeta"><span>' + (m.source_folder_name ? 'فولدر «' + esc(m.source_folder_name) + '» على درايف' : '') +
        (m.verified_at ? ' · متحققة ' + esc(fmtDay(m.verified_at)) : '') +
        (m.counts ? ' · ' + ar2(m.counts.drive_files_total || 0) + ' ملف' : '') + '</span>' +
        ((m.folder_url && m.folder_ok === true) ? '<a class="lbtn" href="' + esc(m.folder_url) + '" target="_blank" rel="noopener">افتح فولدر المناسبات على درايف</a>' : '') +
        '</div>';
      h += '<div class="occtable"><div class="occh"><span>التاريخ</span><span>المناسبة</span><span>الحالة</span><span>الملفات</span></div>' +
        c.occasions.map(function (o) {
          return '<div class="occr"><span class="d">' + esc(fmtDay(o.date)) + '</span>' +
            '<span class="n">' + esc(o.name) + (o.headline ? '<i>' + esc(o.headline) + '</i>' : '') + '</span>' +
            '<span class="s">' + esc(o.status || '—') + '</span>' +
            '<span class="f">' + ar2(o.img) + ' صورة · ' + ar2(o.reels) + ' ريل</span></div>';
        }).join('') + '</div>';
    }
    h += '</div>';
    }
    return h;
  }

  function viewAdmin() {
    var h = '<div class="wrap"><div class="ph"><h1>الإدارة</h1>' +
      '<p>حالة كتابة الوكلاء في اللوحة الجديدة، وجدول أوقات الكتابة، وقواعد Firestore المنشورة.</p></div>';
    h += '<div class="panel"><h2><span class="dot ok"></span>آخر كتابة لكل وكيل من الـ15</h2><table class="sch" id="adm-table"></table></div>';
    h += '<div class="panel" style="margin-top:16px"><h2><span class="dot ok"></span>جدول أوقات الكتابة</h2><table class="sch" id="sch-table"></table></div>';
    h += '<div class="panel" style="margin-top:16px"><h2><span class="dot ok"></span>قواعد Firestore</h2><pre class="rules" id="rules">بيتحمّل…</pre></div>';
    h += '</div>';
    return h;
  }

  /* ---------- render ---------- */
  function render() {
    var b = document.body;
    var v = b.getAttribute("data-view");
    var main = document.getElementById("main");
    if (!main) return;
    if (v === "home") main.innerHTML = viewHome();
    else if (v === "dept") main.innerHTML = viewDept(b.getAttribute("data-dept"));
    else if (v === "agent") {
      main.innerHTML = viewAgent(b.getAttribute("data-agent"));
      var db2 = main.querySelectorAll(".daybar button");
      for (var i = 0; i < db2.length; i++) {
        db2[i].addEventListener("click", function (ev) {
          SELD = this.getAttribute("data-d") || null;
          ev.preventDefault(); render();
        });
      }
    }
    else if (v === "admin") { main.innerHTML = viewAdmin(); fillAdmin(); }
    var f = document.getElementById("foot");
    if (f) {
      var st = [];
      if (!LIVE.ready.cards) st.push("بقرأ كروت آدم…");
      if (!LIVE.ready.agentCards) st.push("بقرأ كروت آسر…");
      f.textContent = st.length ? st.join(" · ") : "البيانات لايف من Firestore — كل رقم جانب تاريخه.";
    }
    var lg = document.getElementById("log");
    if (lg && v === "agent") fillLog(b.getAttribute("data-agent"));
  }

  var SCHEDULE = [
    ["bilal", "07:00"], ["fares", "07:01"], ["amr", "07:02"],
    ["omar", "07:04"], ["youssef", "07:05"], ["loay", "07:06"], ["sameh", "07:07"],
    ["ramy", "07:08"], ["shadi", "07:09"], ["marwan", "07:10"],
    ["fady", "07:12"], ["ashraf", "07:13"], ["hesham", "07:14"]
  ];
  function fillAdmin() {
    var tb = document.getElementById("adm-table");
    if (tb) {
      var h = '<tr><th>الوكيل</th><th>القسم</th><th>آخر كتابة</th><th>بنود</th><th>مشاكل</th><th>الحالة</th></tr>';
      SCHEDULE.forEach(function (s) {
        var c = card(s[0]);
        var fresh = c.updatedAt && (Date.now() - c.updatedAt.getTime()) < 36 * 3600 * 1000;
        h += '<tr><td><a href="/agent-' + s[0] + '"><b>' + esc(c.name) + '</b></a></td><td>' + esc(M.depts[c.dept] ? M.depts[c.dept].name : c.dept) +
          '</td><td>' + (c.updatedAt ? dt(c.updatedAt) : "—") + '</td><td>' + c.status.length + '</td><td>' + c.issues.length +
          '</td><td>' + (c.updatedAt ? (fresh ? "محدّث" : "متأخر") : "لسه مفيش تحديث") + '</td></tr>';
      });
      tb.innerHTML = h;
    }
    var st = document.getElementById("sch-table");
    if (st) {
      var h2 = '<tr><th>الوكيل</th><th>وقت الكتابة اليومي</th><th>بيتحدث كمان</th></tr>';
      SCHEDULE.forEach(function (s) {
        var c = card(s[0]);
        h2 += '<tr><td>' + esc(c.name) + ' — ' + esc(c.label || "") + '</td><td>' + s[1] + ' ص (القاهرة)</td><td>فورًا مع أي تغيير حقيقي في شغله</td></tr>';
      });
      st.innerHTML = h2;
    }
    fetch("/assets/rules.txt").then(function (r) { return r.text(); }).then(function (x) {
      var el = document.getElementById("rules"); if (el) el.textContent = x;
    }).catch(function () { var el = document.getElementById("rules"); if (el) el.textContent = "مش متاح"; });
  }
  function fillLog(id) {
    var el = document.getElementById("log"); if (!el) return;
    if (!db) { el.innerHTML = '<div>مفيش اتصال بقاعدة البيانات.</div>'; return; }
    var a = byId[id];
    if (!a || a.owner !== "adam") { el.innerHTML = '<div>سجل التحديث بيتسجل للوكلاء اللي بيكتبوا في اللوحة الجديدة.</div>'; return; }
    db.collection("boardCards").doc(id).collection("log").orderBy("at", "desc").limit(6).get()
      .then(function (s) {
        if (s.empty) { el.innerHTML = '<div>مفيش سجل لسه.</div>'; return; }
        el.innerHTML = s.docs.map(function (x) {
          var v = x.data();
          return '<div><b>' + dt(toDate(v.at)) + '</b><span>' + esc(mask(v.note || "")) + '</span></div>';
        }).join("");
      }).catch(function () { el.innerHTML = '<div>مش قادر أقرا السجل.</div>'; });
  }

  /* ---------- محرر الكارت (بيظهر بس لصاحب الصفحة) ---------- */
  var CUR = null;
  function cardDoc(c) {
    var o = {
      name: c.name, label: c.label, role: c.role, dept: c.dept, photo: c.photo,
      summary: c.summary || "", drive: c.drive || "",
      links: c.links || [],
      status: c.status.map(function (r) {
        if (r.k === "h") return { h: r.text };
        if (r.k === "n") return { t: r.text };
        return { t: r.label, v: r.value, n: r.note || "", at: (r.at ? r.at.toISOString() : new Date().toISOString()) };
      }),
      issues: c.issues.map(function (i) { return { t: i.t, at: (i.at ? i.at.toISOString() : new Date().toISOString()) }; }),
      lastSourceReadAt: c.sourceReadAt ? c.sourceReadAt.toISOString() : (c.hasData ? (c.lastSourceReadAt || "") : ""),
      days: (c.days || []).map(function (d) {
        return { d: d.d, label: d.label, value: d.value, note: d.note || "", at: d.at ? d.at.toISOString() : null };
      }),
      occasions: (c.occasions || []),
      occasionsMeta: c.occMeta || null,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (c.paused) o.paused = c.paused;
    if (c.seoReport) o.seoReport = c.seoReport;
    if (c.seoApproval) o.seoApproval = c.seoApproval;
    return o;
  }
  function saveCard(id, c, note) {
    if (!db) return Promise.reject(new Error("no db"));
    var ref = db.collection("boardCards").doc(id);
    return ref.set(cardDoc(c), { merge: true }).then(function () {
      return ref.collection("log").add({ note: note, by: "agent-" + id, at: firebase.firestore.FieldValue.serverTimestamp() });
    }).then(function () { toast("اتحفظ"); })
      .catch(function (e) { toast("مش اتحفظ: " + (e.code || e.message)); });
  }
  function toast(msg) {
    var el = document.getElementById("toast");
    if (!el) { el = document.createElement("div"); el.id = "toast"; document.body.appendChild(el); }
    el.textContent = msg; el.className = "on";
    clearTimeout(el._t); el._t = setTimeout(function () { el.className = ""; }, 2600);
  }
  function ask(title, fields) {
    return new Promise(function (res) {
      var ov = document.createElement("div"); ov.className = "ov";
      var f = fields.map(function (x) {
        return '<label>' + esc(x.label) + '<input data-k="' + x.k + '" value="' + esc(x.value || "") + '"></label>';
      }).join("");
      ov.innerHTML = '<div class="modal"><h3>' + esc(title) + '</h3>' + f +
        '<div class="mb"><button class="ok">حفظ</button><button class="no">إلغاء</button></div></div>';
      document.body.appendChild(ov);
      var first = ov.querySelector("input"); if (first) first.focus();
      ov.querySelector(".ok").onclick = function () {
        var o = {}; ov.querySelectorAll("input").forEach(function (i) { o[i.getAttribute("data-k")] = i.value; });
        ov.remove(); res(o);
      };
      ov.querySelector(".no").onclick = function () { ov.remove(); res(null); };
    });
  }
  function onEdit(e) {
    var b = e.target.closest ? e.target.closest("button[data-act]") : null;
    if (!b) return;
    var id = document.body.getAttribute("data-agent"); if (!id) return;
    var c = card(id); var act = b.getAttribute("data-act");
    var i = parseInt(b.getAttribute("data-i"), 10);
    var raw = LIVE.cards[id] || {};
    var rows = (raw.status || []).slice();
    if (act === "add-status") {
      ask("صف جديد", [{ k: "t", label: "العنوان" }, { k: "v", label: "القيمة" }, { k: "n", label: "ملاحظة (اختياري)" }]).then(function (o) {
        if (!o || !o.t) return;
        rows.push({ t: o.t, v: o.v, n: o.n, at: new Date().toISOString() });
        saveCard(id, normAdam(id, Object.assign({}, raw, { status: rows })), "إضافة صف: " + o.t);
      });
    } else if (act === "add-head") {
      ask("عنوان", [{ k: "h", label: "العنوان" }]).then(function (o) {
        if (!o || !o.h) return;
        rows.push({ h: o.h });
        saveCard(id, normAdam(id, Object.assign({}, raw, { status: rows })), "إضافة عنوان: " + o.h);
      });
    } else if (act === "rm-status") {
      rows.splice(i, 1);
      saveCard(id, normAdam(id, Object.assign({}, raw, { status: rows })), "حذف صف");
    } else if (act === "ed-status") {
      var r0 = rows[i] || {};
      ask("تعديل الصف", [{ k: "t", label: "العنوان", value: r0.t || "" }, { k: "v", label: "القيمة", value: r0.v || "" }, { k: "n", label: "ملاحظة", value: r0.n || "" }]).then(function (o) {
        if (!o) return;
        rows[i] = { t: o.t, v: o.v, n: o.n, at: new Date().toISOString() };
        saveCard(id, normAdam(id, Object.assign({}, raw, { status: rows })), "تعديل صف: " + o.t);
      });
    } else if (act === "add-issue") {
      ask("مشكلة جديدة", [{ k: "t", label: "المشكلة" }]).then(function (o) {
        if (!o || !o.t) return;
        var iss = (raw.issues || []).concat([{ t: o.t, at: new Date().toISOString() }]);
        saveCard(id, normAdam(id, Object.assign({}, raw, { issues: iss })), "مشكلة جديدة: " + o.t);
      });
    } else if (act === "rm-issue") {
      var iss2 = (raw.issues || []).slice(); iss2.splice(i, 1);
      saveCard(id, normAdam(id, Object.assign({}, raw, { issues: iss2 })), "اتشالت مشكلة");
    } else if (act === "ed-issue") {
      var it = (raw.issues || [])[i] || {};
      ask("تعديل المشكلة", [{ k: "t", label: "المشكلة", value: it.t || it.text || "" }]).then(function (o) {
        if (!o) return;
        var iss3 = (raw.issues || []).slice(); iss3[i] = { t: o.t, at: new Date().toISOString() };
        saveCard(id, normAdam(id, Object.assign({}, raw, { issues: iss3 })), "تعديل مشكلة");
      });
    } else if (act === "seo-approve") {
      var u2 = (firebase.auth().currentUser || {});
      db.collection("boardCards").doc(id).set({
        seoApproval: { state: "approved", at: firebase.firestore.FieldValue.serverTimestamp(), by: u2.uid || "admin" },
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).then(function () { toast("اتوافق على التقرير"); })
        .catch(function (er) { toast("مش اتحفظ: " + (er.code || er.message)); });
    } else if (act === "del-card") {
      if (!confirm("حذف كارت الوكيل بالكامل؟")) return;
      db.collection("boardCards").doc(id).delete().then(function () { toast("اتحذف"); })
        .catch(function (er) { toast("مش اتحذف: " + (er.code || er.message)); });
    }
  }

  /* ---------- firebase ---------- */
  var db = null;
  function boot() {
    if (typeof firebase === "undefined" || !firebase.initializeApp) {
      document.getElementById("main").innerHTML =
        '<div class="wrap"><div class="ph"><h1>البيانات مش متاحة</h1>' +
        '<p>مكتبة Firebase مش اتحملت. أعد تحميل الصفحة.</p></div></div>';
      return;
    }
    firebase.initializeApp({ apiKey: M.apiKey, authDomain: M.project + ".firebaseapp.com", projectId: M.project });
    db = firebase.firestore();
    try {
      var agId = document.body.getAttribute("data-agent");
      if (agId && firebase.auth) {
        firebase.auth().onAuthStateChanged(function (u) {
          var was = CAN; CAN = !!(u && u.uid === "agent-" + agId); if (was !== CAN) render();
        });
      }
    } catch (e) { console.error("auth", e); }
    document.addEventListener("click", onEdit);
    db.collection("boardCards").onSnapshot(function (s) {
      LIVE.cards = {}; s.forEach(function (doc) { LIVE.cards[doc.id] = doc.data(); });
      LIVE.ready.cards = true; render();
    }, function (e) { LIVE.err.cards = e.code || "error"; LIVE.ready.cards = true; render(); });
    db.collection("agentCards").onSnapshot(function (s) {
      LIVE.agentCards = {}; s.forEach(function (doc) { LIVE.agentCards[doc.id] = doc.data(); });
      LIVE.ready.agentCards = true; render();
    }, function (e) { LIVE.err.agentCards = e.code || "error"; LIVE.ready.agentCards = true; render(); });
  }
  document.addEventListener("DOMContentLoaded", function () {
    document.getElementById("hd").innerHTML = header();
    try { boot(); } catch (e) { console.error("boot", e); }
    try { render(); } catch (e) { console.error("render", e); }
  });
})();
