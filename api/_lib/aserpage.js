// api/_lib/aserpage.js — a page with free-row cards: a heading line, or a row of label / value / note.
// The rows are the same shape the management board used ({h} for a heading, {t,v,n} for a row), so
// whoever writes the card adds and removes rows instead of filling fixed fields.
// Who may read or write is decided by the Firestore rules on the collection, not by this file.
module.exports = function build(deps) {
  const adminDoc = deps.adminDoc, esc = deps.esc;

  const CSS = `<style>
body{background:radial-gradient(1100px 260px at 82% -70px,rgba(56,189,248,.30),transparent 72%),radial-gradient(900px 220px at 12% -80px,rgba(129,140,248,.22),transparent 72%),linear-gradient(180deg,#EAF4FF 0,#F5FAFF 300px,#F8FBFF 100%);background-repeat:no-repeat;background-attachment:fixed}
.aw{max-width:780px;margin:0 auto;padding:14px 12px 46px}
.top{display:flex;align-items:center;gap:11px;background:#fff;border:1px solid #E6EFF8;border-radius:18px;padding:12px 14px}
.top .avfb{width:46px;height:46px;border-radius:50%;flex:none;display:grid;place-items:center;background:#E0F2FE;color:#0369A1;font-size:17px;font-weight:900}
.top b{display:block;font-size:15.5px;font-weight:900}
.top small{display:block;font-size:12px;color:#64748B;font-weight:700;margin-top:1px}
.top .lo{margin-inline-start:auto;font-size:12px;font-weight:800;color:#0F172A;background:#F1F5F9;border:1px solid #E2E8F0;border-radius:10px;padding:7px 11px;text-decoration:none}
.ro{margin-top:10px;font-size:12px;font-weight:800;color:#475569;background:#F1F5F9;border:1px solid #E2E8F0;border-radius:11px;padding:8px 11px;text-align:center}
.lg{background:#fff;border:1px solid #E6EFF8;border-radius:18px;padding:16px 14px;margin-top:12px;max-width:420px}
.lg h2{font-size:16px;font-weight:900;margin:0 0 12px}
.lg label{display:block;font-size:12.5px;font-weight:800;color:#475569;margin-bottom:10px}
.lg input{width:100%;margin-top:5px;border:1px solid #DCE6F1;border-radius:11px;padding:11px 12px;font-family:inherit;font-size:14px;background:#FBFDFF}
.lg button{width:100%;border:0;border-radius:12px;padding:12px;font-family:inherit;font-size:14px;font-weight:900;color:#fff;background:#0284C7}
.err{color:#DC2626;font-size:12.5px;font-weight:800;margin-top:10px;min-height:16px}
.deny{background:#fff;border:1px solid #FECACA;border-radius:16px;padding:16px 14px;margin-top:12px;font-size:13px;font-weight:800;color:#B91C1C;text-align:center}
.cd{background:#fff;border:1px solid #E6EFF8;border-radius:18px;padding:0;margin-top:12px;overflow:hidden}
.cdh{display:flex;align-items:center;gap:9px;padding:13px 14px;border-bottom:1px solid #F1F5F9}
.cdh .dot{width:9px;height:9px;border-radius:50%;background:#0284C7;flex:none}
.cdh h2{font-size:14.5px;font-weight:900;margin:0;flex:1}
.stamp{font-size:10.5px;font-weight:800;color:#64748B;background:#F1F5F9;border-radius:999px;padding:4px 9px;white-space:nowrap;max-width:56%;overflow:hidden;text-overflow:ellipsis}
.stamp.none{color:#94A3B8;background:#F6F8FB}
.cdb{padding:12px 14px 14px}
.vh{font-size:12.5px;font-weight:900;color:#0369A1;background:#EFF8FF;border:1px solid #DBEAFE;border-radius:10px;padding:7px 10px;margin:10px 0 8px}
.vrow{border:1px solid #EDF2F8;border-radius:13px;padding:11px;margin-bottom:9px;background:#FCFDFF}
.vrow .vt{font-size:13px;font-weight:900;color:#0F172A;margin-bottom:6px}
.vrow .vv{font-size:13px;font-weight:800;color:#0F172A;word-break:break-word}
.vrow .vn{font-size:12px;font-weight:800;color:#475569;margin-top:6px;background:#F8FAFC;border-radius:9px;padding:7px 9px;word-break:break-word}
.vnote{font-size:12.5px;font-weight:800;color:#334155;background:#F8FAFC;border-radius:10px;padding:9px 11px;margin-bottom:9px}
.empty{font-size:12.5px;font-weight:800;color:#94A3B8;background:#F8FAFC;border:1px dashed #E2E8F0;border-radius:11px;padding:14px;text-align:center;margin-bottom:10px}
.row{border:1px solid #EDF2F8;border-radius:13px;padding:10px;margin-bottom:9px;background:#FCFDFF}
.row .rh{display:flex;align-items:center;gap:7px;margin-bottom:8px}
.row .rh b{font-size:12px;font-weight:900;color:#0F172A;flex:1}
.row .del{border:1px solid #FCA5A5;color:#DC2626;background:#FEF2F2;border-radius:9px;padding:4px 9px;font-size:11px;font-weight:900;font-family:inherit}
.f{display:block;font-size:11.5px;font-weight:800;color:#64748B;margin-bottom:7px}
.f input,.f textarea{width:100%;margin-top:4px;border:1px solid #DCE6F1;border-radius:10px;padding:9px 10px;font-family:inherit;font-size:13px;background:#fff;color:#0F172A}
.f textarea{min-height:58px;resize:vertical}
.add{border:1px dashed #93C5FD;color:#0369A1;background:#F5FAFF;border-radius:11px;padding:9px 12px;font-family:inherit;font-size:12.5px;font-weight:900;width:100%;margin:2px 0 10px}
.sv{border:0;border-radius:12px;padding:11px 14px;font-family:inherit;font-size:13.5px;font-weight:900;color:#fff;background:#0284C7;width:100%}
.msg{font-size:12px;font-weight:800;margin-top:9px;min-height:15px;color:#059669}
.msg.bad{color:#DC2626}
.warn{font-size:12px;font-weight:800;color:#B45309;background:#FFFBEB;border:1px solid #FDE68A;border-radius:11px;padding:9px 11px;margin:12px 0 0}
.acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
</style>`;

  const BODY = `<div class="aw">
  <div class="top">
    <span class="avfb">__INITIAL__</span>
    <span><b>__NAME__</b><small>__DEPT__ · __SUB__</small></span>
    <a class="lo" href="/admin/logout" id="logout" style="display:none">خروج</a>
  </div>
  <div class="ro" id="roline" style="display:none">العرض للقراءة فقط — الكتابة على الحساب المصرّح له.</div>
  <div class="deny" id="deny" style="display:none"></div>
  <div class="lg" id="login" style="display:none">
    <h2>دخول __NAME__</h2>
    <label>الإيميل<input id="em" type="email" autocomplete="username" dir="ltr"></label>
    <label>كلمة السر<input id="pw" type="password" autocomplete="current-password" dir="ltr"></label>
    <button id="go">دخول</button>
    <div class="err" id="lerr"></div>
  </div>
  <div id="warn"></div>
  __CARDS__
</div>`;

  const cardHtml = (c) => `<section class="cd" data-card="${c.key}">
    <div class="cdh"><span class="dot" style="background:${c.dot}"></span><h2>${esc(c.title)}</h2><span class="stamp none" id="st-${c.key}">لسه مفيش تحديث</span></div>
    <div class="cdb" id="bd-${c.key}"></div>
  </section>`;

  const JS = `<script>
var COLLECTION='__COLLECTION__', DOC='__DOC__', NAME='__NAME__', EDIT_EMAIL='__EDITEMAIL__', CARDS=__CARDSJSON__, ADMIN=__ADMIN__;
var EXTRA=__EXTRA__;
firebase.initializeApp({apiKey:'__KEY__',authDomain:'__PROJECT__.firebaseapp.com',projectId:'__PROJECT__'});
var auth=firebase.auth(), db=firebase.firestore(), ME=null, DATA=null, MODE='', READERR='';
var MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function el(id){return document.getElementById(id);}
function two(n){return (n<10?'0':'')+n;}
function clock(d){var h=d.getHours(),m=d.getMinutes(),ap=h<12?'ص':'م';h=h%12;if(h===0)h=12;return h+':'+two(m)+' '+ap;}
function fmt(ts){if(!ts)return '';var d=(ts.toDate?ts.toDate():new Date(ts));if(isNaN(d.getTime()))return '';return 'يوم '+d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear()+' الساعة '+clock(d);}
function esc2(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c];});}
function stamp(k,st){var e=el('st-'+k);if(!e)return;if(st&&st.at){e.className='stamp';e.textContent='آخر تحديث: '+fmt(st.at);}else{e.className='stamp none';e.textContent='لسه مفيش تحديث';}}

function login(){
  var em=(el('em').value||'').trim(), pw=el('pw').value||'';
  el('lerr').textContent=''; el('go').disabled=true;
  auth.signInWithEmailAndPassword(em,pw).then(function(){el('go').disabled=false;}).catch(function(e){
    el('go').disabled=false; var c=(e&&e.code)||''; var m='تعذر الدخول.';
    if(c==='auth/invalid-email')m='الإيميل مش مظبوط.';
    else if(c==='auth/wrong-password'||c==='auth/invalid-credential'||c==='auth/invalid-login-credentials')m='كلمة السر غلط.';
    else if(c==='auth/user-not-found')m='مفيش حساب بالإيميل ده.';
    else if(c==='auth/too-many-requests')m='محاولات كتير. استنى شوية وجرّب تاني.';
    else m='تعذر الدخول: '+c;
    el('lerr').textContent=m;
  });
}

function rowsOf(k){var d=(DATA&&DATA[k])||[];return Array.isArray(d)?d:[];}

/* ---------- read-only ---------- */
function paintView(){
  var st=(DATA&&DATA.stamps)||{};
  CARDS.forEach(function(c){
    var rows=rowsOf(c.key), out='';
    stamp(c.key,st[c.key]);
    rows.forEach(function(r){
      if(!r)return;
      if(r.h){out+='<div class="vh">'+esc2(r.h)+'</div>';return;}
      if(r.t&&(r.v||r.n)){
        out+='<div class="vrow">'+(r.t?'<div class="vt">'+esc2(r.t)+'</div>':'')
          +(r.v?'<div class="vv">'+esc2(r.v)+'</div>':'')
          +(r.n?'<div class="vn">'+esc2(r.n)+'</div>':'')+'</div>';
        return;
      }
      var plain=r.t||r.n||'';
      if(plain)out+='<div class="vnote">'+esc2(plain)+'</div>';
    });
    el('bd-'+c.key).innerHTML=out||'<div class="empty">'+esc2(c.empty||'فاضي — مستني')+'</div>';
  });
}

/* ---------- editor ---------- */
function rowEl(kind,val){
  var d=document.createElement('div'); d.className='row';
  if(kind==='h'){
    d.innerHTML='<div class="rh"><b>عنوان</b><button class="del" type="button">حذف</button></div>'
      +'<label class="f">نص العنوان<input data-k="h" value="'+esc2(val&&val.h)+'"></label>';
  }else{
    d.innerHTML='<div class="rh"><b>صف</b><button class="del" type="button">حذف</button></div>'
      +'<label class="f">اسم البند<input data-k="t" value="'+esc2(val&&val.t)+'"></label>'
      +'<label class="f">القيمة<input data-k="v" value="'+esc2(val&&val.v)+'"></label>'
      +'<label class="f">ملاحظة<textarea data-k="n">'+esc2(val&&val.n)+'</textarea></label>';
  }
  d.querySelector('.del').onclick=function(){d.remove();};
  return d;
}
function readRows(box){var out=[];box.querySelectorAll('.row').forEach(function(r){
  var o={};r.querySelectorAll('[data-k]').forEach(function(i){var v=i.value.trim();if(v)o[i.getAttribute('data-k')]=v;});
  if(o.h||o.t||o.v||o.n)out.push(o);});return out;}

function paintEdit(){
  var st=(DATA&&DATA.stamps)||{};
  CARDS.forEach(function(c){
    stamp(c.key,st[c.key]);
    var box=el('bd-'+c.key);
    box.innerHTML='<div class="sub" id="rows-'+c.key+'"></div>'
      +'<div class="acts"><button class="add" data-add="row">+ صف</button><button class="add" data-add="head">+ عنوان</button></div>'
      +'<button class="sv" data-save="1">حفظ '+esc2(c.title)+'</button><div class="msg" id="msg-'+c.key+'"></div>';
    var host=el('rows-'+c.key);
    rowsOf(c.key).forEach(function(r){
      if(!r)return;
      host.appendChild(rowEl(r.h?'h':'r',r));
    });
    box.querySelector('[data-add="row"]').onclick=function(){host.appendChild(rowEl('r',null));};
    box.querySelector('[data-add="head"]').onclick=function(){host.appendChild(rowEl('h',null));};
    box.querySelector('[data-save]').onclick=function(){
      var rows=readRows(host), m=el('msg-'+c.key);
      var payload={}; payload[c.key]=rows;
      payload.slug=DOC; payload.name=NAME;
      var s={at:firebase.firestore.FieldValue.serverTimestamp(),by:(ME&&ME.uid)||'',byName:NAME};
      payload.stamps={}; payload.stamps[c.key]=s;
      for(var k in EXTRA)payload[k]=EXTRA[k];
      m.className='msg'; m.textContent='بنحفظ…';
      db.collection(COLLECTION).doc(DOC).set(payload,{merge:true}).then(function(){
        m.textContent='اتحفظ ✓'; return load();
      }).catch(function(e){ m.className='msg bad'; m.textContent='مقدرتش أحفظ: '+((e&&e.code)||'خطأ'); });
    };
  });
}

function paint(){
  var st=(DATA&&DATA.stamps)||{};
  CARDS.forEach(function(c){stamp(c.key,st[c.key]);});
  if(MODE==='edit'){paintEdit();}else{paintView();}
}

function whoami(t){return fetch('/api/whoami',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:t})}).then(function(r){return r.json();}).catch(function(){return {admin:false};});}
function gate(u){
  var em=((u&&u.email)||'').toLowerCase();
  if(EDIT_EMAIL&&em===EDIT_EMAIL.toLowerCase())return Promise.resolve('edit');
  if(ADMIN)return Promise.resolve('edit');
  return u.getIdToken().then(whoami).then(function(j){return (j&&j.admin)?'edit':'';});
}
function load(){
  el('login').style.display='none'; el('deny').style.display='none';
  return db.collection(COLLECTION).doc(DOC).get().then(function(d){
    READERR=''; DATA=d.exists?d.data():null;
  }).catch(function(e){ READERR=(e&&e.code)||'error'; DATA=null; })
  .then(function(){ return gate(ME); })
  .then(function(mode){
    MODE=mode||'';
    if(!MODE){
      el('roline').style.display='none';
      el('deny').style.display='block';
      el('deny').textContent='الحساب ده ('+((ME&&ME.email)||'')+') مش مصرّح له بكروت '+NAME+'.';
      CARDS.forEach(function(c){var b=el('bd-'+c.key); if(b)b.innerHTML='';});
      return;
    }
    el('deny').style.display='none';
    el('roline').style.display=MODE==='edit'?'none':'block';
    el('warn').innerHTML=READERR?'<div class="warn">مش قادر أقرأ الكارت من فايربيز دلوقتي ('+esc2(READERR)+'). اللي تحت ممكن يكون قديم.</div>':'';
    paint();
  });
}

el('go').onclick=login;
el('pw').addEventListener('keydown',function(e){if(e.key==='Enter')login();});
el('logout').onclick=function(e){if(!ME)return;e.preventDefault();auth.signOut().then(function(){location.reload();});};
auth.onAuthStateChanged(function(u){
  ME=u;
  if(!u){
    el('logout').style.display='none';
    el('login').style.display=ADMIN?'none':'block';
    CARDS.forEach(function(c){var b=el('bd-'+c.key); if(b)b.innerHTML='';});
    return;
  }
  el('logout').style.display='inline-block';
  load();
});
</script>`;

  return function renderAsers(cfg) {
    const cards = cfg.cards || [{ key: 'status', title: 'كارت الحالة', dot: '#0284C7' }];
    const cardsHtml = cards.map(cardHtml).join('\n');
    const html = BODY
      .split('__INITIAL__').join(esc(String(cfg.name || '؟').slice(0, 1)))
      .split('__NAME__').join(esc(cfg.name))
      .split('__DEPT__').join(esc(cfg.dept || ''))
      .split('__SUB__').join(esc(cfg.sub || ''))
      .split('__CARDS__').join(cardsHtml);
    const js = JS
      .split('__COLLECTION__').join(cfg.collection)
      .split('__DOC__').join(cfg.doc)
      .split('__NAME__').join(String(cfg.name || '').replace(/\\/g, '').replace(/'/g, "\\'"))
      .split('__EDITEMAIL__').join(cfg.editEmail || '')
      .split('__CARDSJSON__').join(JSON.stringify(cards.map((c) => ({ key: c.key, title: c.title, empty: c.empty || 'فاضي — مستني' }))))
      .split('__ADMIN__').join(cfg.admin ? 'true' : 'false')
      .split('__EXTRA__').join(JSON.stringify(cfg.extra || {}))
      .split('__KEY__').join(cfg.key)
      .split('__PROJECT__').join(cfg.project);
    return adminDoc({
      title: cfg.name + ' · كروت الوكيل',
      email: '',
      css: CSS,
      body: html,
      scripts: cfg.sdk + js,
    });
  };
};
