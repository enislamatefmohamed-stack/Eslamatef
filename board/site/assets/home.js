/* الرئيسية — نفس شكل اللوحة القديمة، لكن كل رقم لايف من Firestore. */
(function () {
  var M = window.BOARD_META, AG = window.AGENTS || [];
  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var NO_PROB = /لا\s*يوجد\s*(مشاكل|مشكلة)|لا\s*توجد\s*(مشاكل|مشكلة)|مفيش\s*(مشاكل|مشكلة)/;
  function realIssues(arr) {
    return (arr || []).filter(function (p) {
      var t = (typeof p === "string" ? p : (p && (p.t || p.title || p.text)) || "").trim();
      return t && !NO_PROB.test(t);
    }).length;
  }
  function stamp(d) {
    if (!d) return "—";
    try {
      return new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", day: "numeric", month: "long" }).format(d) +
        " · " + new Intl.DateTimeFormat("ar-EG", { timeZone: "Africa/Cairo", hour: "numeric", minute: "2-digit", hour12: true }).format(d);
    } catch (e) { return "—"; }
  }
  function toDate(v) {
    if (!v) return null;
    if (v instanceof Date) return v;
    if (typeof v.toDate === "function") return v.toDate();
    if (typeof v === "object" && typeof v.seconds === "number") return new Date(v.seconds * 1000);
    var x = new Date(v); return isNaN(x) ? null : x;
  }
  var COLORS = { social: "#0f7d9c", planning: "#8a6a1f", site: "#2f6b5e", freelance: "#a0466b",
    courses: "#1668d6", lessons: "#2f7a6b", marketing: "#9a5b3c", hacker: "#6b5a9e" };
  var LIVE = { board: null, aser: null };

  function deptRow(name, color, agents, probs, when, slug) {
    var pill = probs ? (probs === 1 ? "مشكلة واحدة" : ar(probs) + " مشاكل") : "تمام";
    return '<a class="dept" href="/' + slug + '" aria-label="' + name + ' — افتح صفحة القسم">' +
      '<span class="dot" style="background:' + color + '1a;color:' + color + '">' +
      '<svg viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 12h10M4 18h7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span>' +
      '<div class="dept-main"><div class="dept-name">' + name + '</div>' +
      '<div class="dept-meta"><i>' + ar(agents) + ' وكيل</i><i>' + (probs ? (probs === 1 ? "مشكلة واحدة" : ar(probs) + " مشاكل") : "مفيش مشاكل") + '</i></div></div>' +
      '<div class="dept-left"><span class="pill ' + (probs ? "warn" : "ok") + '">' + pill + '</span>' +
      '<span class="when">آخر تحديث ' + when + '</span></div>' +
      '<span class="go"><svg viewBox="0 0 24 24" fill="none"><path d="M14 6l-6 6 6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>';
  }
  function deptsOf(owner) {
    var out = [];
    Object.keys(M.depts).filter(function (k) { return M.depts[k].owner === owner; })
      .sort(function (a, b) { return M.depts[a].order - M.depts[b].order; })
      .forEach(function (k) { out.push({ slug: k, name: M.depts[k].name, color: COLORS[k] || "#2f6b5e" }); });
    return out;
  }
  function renderBig(which, list) {
    var box = document.getElementById("stats-" + which); if (!box) return null;
    var agents = 0, probs = 0, latest = null;
    list.forEach(function (x) {
      agents += (x.agents || 0); probs += (x.probs || 0);
      if (x.iso && (!latest || x.iso > latest)) latest = x.iso;
    });
    box.innerHTML =
      '<span class="pill blue"><b>' + ar(list.length) + '</b> أقسام</span>' +
      '<span class="pill neutral"><b>' + ar(agents) + '</b> وكيل</span>' +
      (probs ? '<span class="pill warn"><b>' + ar(probs) + '</b> مشاكل مفتوحة</span>' : '<span class="pill ok">تمام — مفيش مشاكل</span>');
    var lst = document.getElementById("list-" + which);
    if (lst) lst.innerHTML = list.map(function (x) {
      return deptRow(x.name, x.color, x.agents || 0, x.probs || 0, stamp(x.iso), x.slug);
    }).join("");
    return { agents: agents, probs: probs, latest: latest };
  }
  function paint() {
    try { return paint0(); } catch (e) { document.title = 'ERR ' + (e && e.message); return null; }
  }
  function paint0() {
    if (!LIVE.board && !LIVE.aser) return;
    var groups = { adam: {}, aser: {} };
    deptsOf("adam").forEach(function (d) { groups.adam[d.slug] = { agents: 0, probs: 0, iso: null }; });
    deptsOf("aser").forEach(function (d) { groups.aser[d.slug] = { agents: 0, probs: 0, iso: null }; });
    AG.forEach(function (a) {
      var g = groups[a.owner]; if (!g) return;
      var row = g[a.dept]; if (!row) return;
      var src = a.owner === "adam" ? (LIVE.board || {})[a.id] : (LIVE.aser || {})[a.id];
      if (!src) return;
      row.agents++;
      row.probs += realIssues(src.issues);
      var d = toDate(src.updatedAt) || toDate(src.lastUpdate);
      if (d && (!row.iso || d > row.iso)) row.iso = d;
    });
    var adamList = deptsOf("adam").map(function (d) { return Object.assign({}, d, groups.adam[d.slug]); });
    var aserList = deptsOf("aser").map(function (d) { return Object.assign({}, d, groups.aser[d.slug]); });
    document.title = 'D1 ' + aserList.length + ' ' + adamList.length + ' ' + (!!document.getElementById('stats-asser'));
    var s1 = null, s2 = null;
    try { s1 = renderBig("adam", adamList); } catch (e1) { var b1 = document.getElementById("stats-adam"); if (b1) b1.textContent = "err: " + e1.message; }
    try { s2 = renderBig("aser", aserList); } catch (e2) { var b2 = document.getElementById("stats-asser"); if (b2) b2.textContent = "err: " + e2.message; }
    var all = [s1, s2].filter(Boolean);
    var latest = null; all.forEach(function (s) { if (s.latest && (!latest || s.latest > latest)) latest = s.latest; });
    var tA = document.getElementById("t-agents"); if (tA) tA.textContent = ar(AG.length);
    var tP = document.getElementById("t-probs"); if (tP) tP.textContent = ar(all.reduce(function (n, s) { return n + s.probs; }, 0));
    var tD = document.getElementById("t-depts"); if (tD) tD.textContent = ar(8);
    var tO = document.getElementById("t-ok"); if (tO) tO.textContent = stamp(latest);
    var upd = document.getElementById("upd"); if (upd) upd.textContent = "آخر تحديث: " + stamp(latest);
  }
  function toggle(id) {
    var card = document.getElementById("card-" + id); if (!card) return;
    var open = card.classList.toggle("open");
    card.querySelector(".big-head").setAttribute("aria-expanded", open ? "true" : "false");
  }
  ["adam", "aser"].forEach(function (id) {
    var card = document.getElementById("card-" + id);
    if (card) card.querySelector(".big-head").addEventListener("click", function () { toggle(id); });
  });
  try {
    firebase.initializeApp({ apiKey: M.apiKey, authDomain: M.project + ".firebaseapp.com", projectId: M.project });
    var db = firebase.firestore();
    db.collection("boardCards").onSnapshot(function (s) {
      var o = {}; s.forEach(function (d) { o[d.id] = d.data(); }); LIVE.board = o; paint();
    }, function () { LIVE.board = {}; paint(); });
    db.collection("agentCards").onSnapshot(function (s) {
      var o = {}; s.forEach(function (d) { o[d.id] = d.data(); }); LIVE.aser = o; paint();
    }, function () { LIVE.aser = {}; paint(); });
  } catch (e) {
    var w = document.getElementById("cards");
    if (w) w.parentNode.insertBefore(el("div", "err", "البيانات مش متاحة — مكتبة Firebase مش اتحملت."), w.nextSibling);
  }
})();
