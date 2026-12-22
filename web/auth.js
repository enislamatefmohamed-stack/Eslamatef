/* /auth.js — one Firebase session for the whole site.
   Every page loads this: it signs the visitor in from the saved browser session
   (localStorage/IndexedDB persistence), keeps them signed in across full page loads,
   and paints the header account slot (#sub): name + avatar when signed in,
   "تسجيل الدخول" when signed out. Nothing here ever signs a visitor out by itself. */
(function () {
  'use strict';

  var PROJECT = 'eslam-atef-code-ai';
  var KEY = 'AIzaSyC2cfDKEt__EQmHRDeTUD660w2Ztr2vS5U';
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var USER_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';
  var ADMIN_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z"/><path d="M9 12l2 2 4-4"/></svg>';
  var OUT_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>';

  var CSS = [
    '.ea-acct{display:inline-flex;align-items:center;gap:8px;border:0;cursor:pointer;font-family:inherit;background:#EFF6FF;color:#0F172A;border-radius:99px;padding:4px 12px 4px 4px;font-weight:800;font-size:13px;max-width:170px;line-height:1.2}',
    '.ea-acct:hover{background:#DBEAFE}',
    '.ea-av{width:30px;height:30px;border-radius:50%;object-fit:cover;background:#0284C7;color:#fff;display:grid;place-items:center;font-weight:800;font-size:14px;flex:none;overflow:hidden}',
    '.ea-nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:110px}',
    '.ea-login{display:inline-flex;align-items:center;gap:6px;background:#0284C7;color:#fff!important;border-radius:12px;padding:9px 14px;font-weight:800;font-size:13px;white-space:nowrap;text-decoration:none!important}',
    '.ea-login:hover{background:#0369A1}',
    '.ea-pop{position:fixed;z-index:120;background:#fff;color:#0F172A;border:1px solid #E2E8F0;border-radius:14px;box-shadow:0 14px 36px rgba(15,23,42,.2);padding:8px;width:250px;display:none;font-family:Cairo,system-ui,Tahoma,sans-serif}',
    '.ea-pop.on{display:block}',
    '.ea-pop .hd{display:flex;gap:10px;align-items:center;padding:8px 8px 10px;border-bottom:1px solid #E2E8F0;margin-bottom:6px}',
    '.ea-pop .hd .ea-av{width:38px;height:38px;font-size:16px}',
    '.ea-pop .hd b{display:block;font-size:13.5px;font-weight:800;color:#0F172A}',
    '.ea-pop .hd span{display:block;font-size:11px;color:#64748B;direction:ltr;text-align:right;overflow:hidden;text-overflow:ellipsis;max-width:170px}',
    '.ea-pop a,.ea-pop button{display:flex;align-items:center;gap:9px;width:100%;padding:10px;border:0;background:none;border-radius:9px;font-family:inherit;font-size:13.5px;font-weight:700;color:#334155;cursor:pointer;text-align:right;text-decoration:none!important}',
    '.ea-pop a:hover,.ea-pop button:hover{background:#EFF6FF;color:#0284C7}',
    'html[data-theme=dark] .ea-acct{background:#162032;color:#F9FAFB}',
    'html[data-theme=dark] .ea-pop{background:#111827;color:#F9FAFB;border-color:#1F293D}',
    'html[data-theme=dark] .ea-pop .hd{border-color:#1F293D}',
    'html[data-theme=dark] .ea-pop .hd b{color:#F9FAFB}',
    'html[data-theme=dark] .ea-pop a,html[data-theme=dark] .ea-pop button{color:#CBD5E1}',
    'html[data-theme=dark] .ea-pop a:hover,html[data-theme=dark] .ea-pop button:hover{background:#162032;color:#38BDF8}',
    '@media(max-width:480px){.ea-acct{font-size:12px;padding:3px 9px 3px 3px;gap:6px;max-width:130px}.ea-av{width:26px;height:26px;font-size:12px}.ea-nm{max-width:72px}.ea-login{padding:7px 10px;font-size:12px;gap:5px}.ea-login svg{width:14px;height:14px}}'
  ].join('');

  // GA4: a signed-in visit is counted once per browser session (sessionStorage), so the admin
  // dashboard can split real visits into members and signed-out visitors. Signed-out visits stay
  // in the normal page_view stream, so members + guests = all users.
  var VISIT_KEY = 'ea_member_visit';
  function gaEvent(name) {
    try {
      if (typeof window.gtag !== 'function') {
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };
      }
      window.gtag('event', name);
    } catch (e) { }
  }
  function countMemberVisit(u) {
    if (!u) return;
    try {
      if (sessionStorage.getItem(VISIT_KEY) === '1') return;
      sessionStorage.setItem(VISIT_KEY, '1');
    } catch (e) { }
    gaEvent('member_visit');
  }

  var state = { user: null, ready: false, err: null };
  var queue = [];
  var started = false;

  function style() {
    if (document.getElementById('ea-auth-css')) return;
    var s = document.createElement('style');
    s.id = 'ea-auth-css';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function initials(u) {
    var n = String((u && (u.displayName || u.email)) || '').trim();
    return n ? n.charAt(0).toUpperCase() : '؟';
  }
  function firstName(u) {
    var n = String((u && (u.displayName || '')) || '').trim();
    if (!n) n = String((u && u.email) || '').split('@')[0] || 'حسابي';
    return n.split(/\s+/)[0];
  }
  function avatar(u) {
    var pic = u && u.photoURL;
    if (pic) return '<img class="ea-av" src="' + pic.replace(/"/g, '%22') + '" alt="" referrerpolicy="no-referrer">';
    return '<span class="ea-av">' + initials(u) + '</span>';
  }

  function slot() { return document.getElementById('sub'); }

  function mount() {
    var el = slot();
    if (!el) return;
    var box = document.createElement('span');
    box.id = 'ea-auth-slot';
    box.style.cssText = 'display:inline-flex;align-items:center;flex:none';
    el.parentNode.replaceChild(box, el);
    render(state.user);
  }

  function render(u) {
    style();
    var box = document.getElementById('ea-auth-slot');
    if (!box) return;
    if (u) {
      box.innerHTML = '<button type="button" class="ea-acct" id="ea-acct-btn" aria-haspopup="true" aria-expanded="false">' +
        avatar(u) + '<span class="ea-nm">' + esc(firstName(u)) + '</span></button>';
      document.getElementById('ea-acct-btn').onclick = openMenu;
    checkAdmin();
    } else {
      box.innerHTML = '<a class="ea-login" href="/profile">' + USER_ICON + '<span>تسجيل الدخول</span></a>';
    }
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function closeMenu() {
    var p = document.getElementById('ea-pop');
    if (p) p.classList.remove('on');
    var b = document.getElementById('ea-acct-btn');
    if (b) b.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', outside, true);
  }
  function outside(e) {
    var p = document.getElementById('ea-pop');
    if (p && !p.contains(e.target) && e.target.id !== 'ea-acct-btn') closeMenu();
  }

  // The admin link is added to the DOM only after the server confirms the signed-in user is an
  // admin. For everyone else it never exists in the DOM — not hidden, absent.
  var adminState = null; // null = not asked yet, true/false = answer from /api/whoami
  function adminLink() {
    if (adminState !== true) return;
    var p = document.getElementById('ea-pop');
    if (!p || document.getElementById('ea-admin-link')) return;
    var a = document.createElement('a');
    a.id = 'ea-admin-link';
    a.href = '/admin';
    a.innerHTML = ADMIN_ICON + ' لوحة الإدارة';
    var out = document.getElementById('ea-out');
    if (out) p.insertBefore(a, out); else p.appendChild(a);
  }
  function checkAdmin() {
    var u = state.user;
    if (!u || adminState !== null) return;
    if (typeof u.getIdToken !== 'function') { adminState = false; return; }
    u.getIdToken().then(function (t) {
      return fetch('/api/whoami', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken: t }) });
    }).then(function (r) { return r.json(); }).then(function (j) {
      adminState = !!(j && j.admin === true);
      if (adminState) adminLink();
    }).catch(function () { adminState = false; });
  }

  function openMenu() {
    var u = state.user; if (!u) return;
    var p = document.getElementById('ea-pop');
    if (!p) {
      p = document.createElement('div');
      p.id = 'ea-pop';
      p.className = 'ea-pop';
      document.body.appendChild(p);
    }
    p.innerHTML = '<div class="hd">' + avatar(u) + '<div><b>' + esc(u.displayName || firstName(u)) + '</b>' +
      '<span>' + esc(u.email || '') + '</span></div></div>' +
      '<a href="/profile">' + USER_ICON + ' حسابي وكورساتي</a>' +
      '<button type="button" id="ea-out">' + OUT_ICON + ' تسجيل الخروج</button>';
    var btn = document.getElementById('ea-acct-btn');
    var r = btn.getBoundingClientRect();
    p.classList.add('on');
    var w = p.offsetWidth || 250, h = p.offsetHeight || 160;
    var top = r.bottom + 8;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 8);
    var left = r.left + r.width - w;
    if (left < 8) left = 8;
    if (left + w > window.innerWidth - 8) left = window.innerWidth - w - 8;
    p.style.top = top + 'px';
    p.style.left = left + 'px';
    btn.setAttribute('aria-expanded', 'true');
    document.getElementById('ea-out').onclick = signOut;
    adminLink();
    setTimeout(function () { document.addEventListener('click', outside, true); }, 0);
  }

  function signOut() {
    closeMenu();
    var done = function () { location.href = '/'; };
    try {
      var pr = firebase.auth().signOut();
      if (pr && pr.then) pr.then(done, done); else done();
    } catch (e) { done(); }
  }

  function signIn() {
    return new Promise(function (resolve, reject) {
      ready(function (err) {
        if (err) { reject(new Error('sdk')); return; }
        try {
          firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(resolve, reject);
        } catch (e) { reject(e); }
      });
    });
  }

  function flush() {
    var q = queue; queue = [];
    for (var i = 0; i < q.length; i++) { try { q[i](state.err); } catch (e) { } }
  }

  function ready(cb) {
    if (state.ready) { cb(state.err); return; }
    queue.push(cb);
  }

  function loadSdk(done) {
    if (window.firebase && window.firebase.auth) { done(); return; }
    var s = document.createElement('script');
    s.src = SDK + 'firebase-app-compat.js';
    s.onload = function () {
      var a = document.createElement('script');
      a.src = SDK + 'firebase-auth-compat.js';
      a.onload = function () { done(); };
      a.onerror = function () { done('sdk'); };
      document.head.appendChild(a);
    };
    s.onerror = function () { done('sdk'); };
    document.head.appendChild(s);
  }

  function start() {
    if (started) return;
    started = true;
    loadSdk(function (err) {
      if (err) { state.err = err; state.ready = true; flush(); return; }
      try { firebase.initializeApp({ apiKey: KEY, authDomain: PROJECT + '.firebaseapp.com', projectId: PROJECT }); } catch (e) { }
      var auth;
      try { auth = firebase.auth(); } catch (e) { state.err = 'sdk'; state.ready = true; flush(); return; }
      // Explicit: the session lives in this browser and survives every full page load.
      var p = null;
      try { p = auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch (e) { }
      var watch = function () {
        auth.onAuthStateChanged(function (u) {
          state.user = u || null;
          state.ready = true;
          render(state.user);
          flush();
          countMemberVisit(state.user);
        }, function () {
          // Auth failed to answer: do not count this page load at all, so a broken session is
          // never recorded as a guest visit.
          state.ready = true;
          render(state.user);
          flush();
        });
      };
      if (p && p.then) p.then(watch, watch); else watch();
    });
  }

  window.EA_AUTH = {
    ready: ready,
    user: function () { return state.user; },
    render: function (u) { state.user = u || null; render(state.user); },
    signIn: signIn,
    signOut: signOut,
    start: start
  };

  style();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { mount(); start(); });
  } else {
    mount(); start();
  }
})();
